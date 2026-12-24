package sa.majlis.tv;

import android.content.Context;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;

import java.io.File;
import java.io.IOException;
import java.util.concurrent.ExecutorService;

/** يشغّل الأذان. يُحفظ كل تسجيل على الجهاز بعد أول تنزيل، وعند تعذّره يعمل التنبيه الهادئ المدمج. */
final class Sound {
    interface Listener {
        void on(String state);
    }

    private final Context context;
    private final ExecutorService io;
    private final Listener listener;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private MediaPlayer player;
    private MediaPlayer speech;
    private int speechTurn;
    private int turn; // يلغي الطلبات القديمة

    Sound(Context context, ExecutorService io, Listener listener) {
        this.context = context;
        this.io = io;
        this.listener = listener;
    }

    void play(final String src, final int volume) {
        ui.post(() -> {
            release();
            final int me = ++turn;
            if (src.equals("chime")) {
                start(null, volume);
            } else if (src.startsWith("file:")) {
                start(new File(String.valueOf(Uri.parse(src).getPath())), volume);
            } else {
                final File f = new File(context.getFilesDir(), "adhan-" + Integer.toHexString(src.hashCode()));
                if (f.length() > 0) {
                    start(f, volume);
                    return;
                }
                listener.on("loading");
                io.execute(() -> {
                    boolean ok = true;
                    try {
                        Net.file(src, f);
                    } catch (IOException | RuntimeException e) {
                        ok = false;
                    }
                    final boolean done = ok;
                    ui.post(() -> {
                        if (me != turn) return;
                        listener.on(done ? "ready" : "error");
                        start(done ? f : null, volume);
                    });
                });
            }
        });
    }

    void stop() {
        ui.post(() -> {
            turn++;
            release();
        });
    }

    /** يقرأ مقاطع صوتية من الإنترنت بالتتابع (قراءة الأذكار بالعربية عند غياب صوت الجهاز). */
    void speakOnline(final java.util.List<String> urls, final Runnable onFail) {
        ui.post(() -> {
            stopSpeech();
            if (urls.isEmpty()) {
                if (onFail != null) onFail.run();
                return;
            }
            chunk(urls, 0, ++speechTurn, onFail);
        });
    }

    private void chunk(final java.util.List<String> urls, final int i, final int me, final Runnable onFail) {
        if (me != speechTurn || i >= urls.size()) return;
        io.execute(() -> {
            File f = new File(context.getCacheDir(), "tts" + Integer.toHexString(urls.get(i).hashCode()));
            boolean ok = f.length() > 0;
            if (!ok) {
                try {
                    Net.file(urls.get(i), f);
                    ok = f.length() > 0;
                } catch (IOException | RuntimeException e) {
                    ok = false;
                }
            }
            final boolean done = ok;
            ui.post(() -> {
                if (me != speechTurn) return;
                if (!done) {
                    if (i == 0 && onFail != null) onFail.run();
                    return;
                }
                MediaPlayer p = speech = new MediaPlayer();
                try {
                    p.setAudioAttributes(new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_MEDIA)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
                    p.setDataSource(f.getPath());
                    p.setOnPreparedListener(MediaPlayer::start);
                    p.setOnCompletionListener(x -> {
                        x.release();
                        if (speech == x) speech = null;
                        chunk(urls, i + 1, me, onFail);
                    });
                    p.setOnErrorListener((x, what, extra) -> {
                        x.release();
                        if (speech == x) speech = null;
                        return true;
                    });
                    p.prepareAsync();
                } catch (IOException | RuntimeException e) {
                    chunk(urls, i + 1, me, onFail);
                }
            });
        });
    }

    void stopSpeech() {
        ui.post(() -> {
            speechTurn++;
            if (speech != null) {
                speech.release();
                speech = null;
            }
        });
    }

    private void release() {
        if (player != null) player.release();
        player = null;
    }

    private void start(File f, int volume) {
        release();
        final MediaPlayer p = player = new MediaPlayer();
        try {
            p.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            if (f == null) {
                try (AssetFileDescriptor a = context.getAssets().openFd("chime.wav")) {
                    p.setDataSource(a.getFileDescriptor(), a.getStartOffset(), a.getLength());
                }
            } else {
                p.setDataSource(f.getPath());
            }
            float v = Math.max(0, Math.min(100, volume)) / 100f;
            p.setVolume(v * v, v * v);
            p.setOnPreparedListener(MediaPlayer::start);
            p.setOnCompletionListener(x -> {
                if (player == x) release();
            });
            p.setOnErrorListener((x, what, extra) -> {
                if (player == x) fail(f, volume);
                return true;
            });
            p.prepareAsync();
        } catch (IOException | RuntimeException e) {
            fail(f, volume);
        }
    }

    /** ملف تالف: نحذف نسخة التنزيل ليُعاد تحميلها، ونشغّل التنبيه المدمج. */
    private void fail(File f, int volume) {
        release();
        if (f == null) return;
        if (f.getName().startsWith("adhan-")) f.delete();
        listener.on("error");
        start(null, volume);
    }
}
