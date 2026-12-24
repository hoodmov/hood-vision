package fr.hood.vision;

import android.app.Activity;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.TextView;

import androidx.media3.common.C;
import androidx.media3.common.Format;
import androidx.media3.common.MediaItem;
import androidx.media3.common.MediaMetadata;
import androidx.media3.common.PlaybackException;
import androidx.media3.common.Player;
import androidx.media3.common.Tracks;
import androidx.media3.common.util.UnstableApi;
import androidx.media3.datasource.DefaultHttpDataSource;
import androidx.media3.exoplayer.DefaultRenderersFactory;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.exoplayer.source.DefaultMediaSourceFactory;
import androidx.media3.ui.DefaultTimeBar;
import androidx.media3.ui.PlayerView;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/** Lecteur vidéo plein écran : pistes son, sous-titres, épisode suivant, et position partagée entre les télés. */
@UnstableApi
public class Lecteur extends Activity {
    private static final int BRAISE = Color.rgb(0xF4, 0x7A, 0x2C);
    private final Handler horloge = new Handler(Looper.getMainLooper());
    private JSONObject demande;
    private ExoPlayer lecteur;
    private PlayerView vue;
    private TextView titre;
    private SharedPreferences gouts;
    private long dernierEnvoi;
    private int depart;
    private long position;

    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        gouts = getSharedPreferences("langues", MODE_PRIVATE);
        try {
            demande = new JSONObject(getIntent().getStringExtra("demande"));
            position = (long) (demande.optDouble("debut", 0) * 1000);
        } catch (JSONException | NullPointerException e) {
            finish();
            return;
        }
        if (etat != null) {
            depart = etat.getInt("rang");
            position = etat.getLong("position");
        }
        vue = new PlayerView(this);
        vue.setBackgroundColor(Color.BLACK);
        vue.setShowSubtitleButton(true);
        vue.setShowBuffering(PlayerView.SHOW_BUFFERING_WHEN_PLAYING);
        vue.setControllerShowTimeoutMs(3500);
        vue.setKeepContentOnPlayerReset(true);
        DefaultTimeBar temps = vue.findViewById(androidx.media3.ui.R.id.exo_progress);
        if (temps != null) { temps.setPlayedColor(BRAISE); temps.setScrubberColor(Color.WHITE); }
        titre = new TextView(this);
        titre.setTextColor(Color.WHITE);
        titre.setTextSize(20);
        titre.setShadowLayer(8, 0, 1, Color.BLACK);
        int marge = Math.round(28 * getResources().getDisplayMetrics().density);
        titre.setPadding(marge * 2, marge, marge * 2, 0);
        vue.setControllerVisibilityListener((PlayerView.ControllerVisibilityListener) v -> titre.setVisibility(v));
        FrameLayout cadre = new FrameLayout(this);
        cadre.addView(vue, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        cadre.addView(titre, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.TOP));
        setContentView(cadre);
    }

    @Override
    protected void onStart() {
        super.onStart();
        if (demande != null) ouvrir();
    }

    private void ouvrir() {
        DefaultHttpDataSource.Factory http = new DefaultHttpDataSource.Factory()
                .setUserAgent("HoodVision/1.0 (Android TV)").setAllowCrossProtocolRedirects(true).setConnectTimeoutMs(15000).setReadTimeoutMs(30000);
        // Le décodeur de la télé d'abord, puis le décodeur logiciel pour les sons Dolby et DTS qu'elle ne connaît pas.
        DefaultRenderersFactory rendus = new DefaultRenderersFactory(this)
                .setExtensionRendererMode(DefaultRenderersFactory.EXTENSION_RENDERER_MODE_ON).setEnableDecoderFallback(true);
        lecteur = new ExoPlayer.Builder(this, rendus)
                .setMediaSourceFactory(new DefaultMediaSourceFactory(http))
                .setSeekBackIncrementMs(10000).setSeekForwardIncrementMs(10000)
                .setHandleAudioBecomingNoisy(true).build();
        String son = gouts.getString("son", "fr"), texte = gouts.getString("texte", "");
        lecteur.setTrackSelectionParameters(lecteur.getTrackSelectionParameters().buildUpon()
                .setPreferredAudioLanguage(son).setPreferredTextLanguage(texte.isEmpty() ? null : texte).build());
        List<MediaItem> file = new ArrayList<>();
        JSONArray f = demande.optJSONArray("file");
        for (int i = 0; f != null && i < f.length(); i++) {
            JSONObject e = f.optJSONObject(i);
            file.add(new MediaItem.Builder().setMediaId(e.optString("id")).setUri(e.optString("url"))
                    .setMediaMetadata(new MediaMetadata.Builder().setTitle(e.optString("titre")).setSubtitle(e.optString("sous")).build()).build());
        }
        if (file.isEmpty()) { finish(); return; }
        lecteur.setMediaItems(file, Math.min(depart, file.size() - 1), position > 0 ? position : C.TIME_UNSET);
        lecteur.addListener(new Player.Listener() {
            @Override
            public void onMediaItemTransition(MediaItem item, int raison) {
                nommer(item);
            }

            @Override
            public void onPositionDiscontinuity(Player.PositionInfo avant, Player.PositionInfo apres, int raison) {
                // Passage à l'épisode suivant : celui qu'on quitte est marqué comme vu jusqu'où il a été lu.
                if (raison == Player.DISCONTINUITY_REASON_AUTO_TRANSITION && avant.mediaItem != null && avant.mediaItemIndex != apres.mediaItemIndex) {
                    Positions.noter(Lecteur.this, avant.mediaItem.mediaId, avant.positionMs, avant.positionMs, demande.optString("appareil"));
                    envoyer();
                }
            }

            @Override
            public void onIsPlayingChanged(boolean joue) {
                noter();
                if (!joue && lecteur != null && lecteur.getPlaybackState() == Player.STATE_READY) envoyer();
            }

            @Override
            public void onPlaybackStateChanged(int etat) {
                if (etat == Player.STATE_ENDED) { noter(); envoyer(); finish(); }
            }

            @Override
            public void onTracksChanged(Tracks pistes) {
                retenirLangues(pistes);
            }

            @Override
            public void onPlayerError(PlaybackException e) {
                noter();
                titre.setText(message(e));
                titre.setVisibility(View.VISIBLE);
            }
        });
        nommer(lecteur.getCurrentMediaItem()); // le premier film est posé avant l'écoute des changements
        vue.setPlayer(lecteur);
        lecteur.setPlayWhenReady(true);
        lecteur.prepare();
        horloge.postDelayed(battement, 5000);
    }

    private void nommer(MediaItem item) {
        if (item == null) return;
        CharSequence sous = item.mediaMetadata.subtitle;
        titre.setText(sous == null || sous.length() == 0 ? item.mediaMetadata.title : item.mediaMetadata.title + ", " + sous);
    }

    private static String message(PlaybackException e) {
        switch (e.errorCode) {
            case PlaybackException.ERROR_CODE_IO_NETWORK_CONNECTION_FAILED:
            case PlaybackException.ERROR_CODE_IO_NETWORK_CONNECTION_TIMEOUT:
                return "Connexion perdue. Vérifie le Wi-Fi, puis appuie sur OK pour réessayer.";
            case PlaybackException.ERROR_CODE_IO_BAD_HTTP_STATUS:
            case PlaybackException.ERROR_CODE_IO_FILE_NOT_FOUND:
                return "Ton hébergement ne donne pas accès à ce fichier. Actualise la playlist dans les réglages.";
            case PlaybackException.ERROR_CODE_DECODER_INIT_FAILED:
            case PlaybackException.ERROR_CODE_DECODING_FAILED:
            case PlaybackException.ERROR_CODE_DECODING_FORMAT_UNSUPPORTED:
            case PlaybackException.ERROR_CODE_DECODING_FORMAT_EXCEEDS_CAPABILITIES:
                return "Ce Chromecast ne sait pas décoder cette vidéo. Essaie une autre version du film.";
            default:
                return "Lecture impossible (" + e.getErrorCodeName() + "). Appuie sur OK pour réessayer.";
        }
    }

    /** Garde les langues choisies dans le lecteur pour les prochains films. */
    private void retenirLangues(Tracks pistes) {
        if (pistes.isEmpty()) return;
        String son = null, texte = "";
        for (Tracks.Group g : pistes.getGroups()) {
            for (int i = 0; i < g.length; i++) {
                if (!g.isTrackSelected(i)) continue;
                Format f = g.getTrackFormat(i);
                if (g.getType() == C.TRACK_TYPE_AUDIO && f.language != null) son = f.language;
                if (g.getType() == C.TRACK_TYPE_TEXT && f.language != null) texte = f.language;
            }
        }
        // Seul un choix fait à la main compte, pas la sélection automatique d'un film qui n'a qu'une langue.
        if (lecteur == null || lecteur.getTrackSelectionParameters().overrides.isEmpty()
                && lecteur.getTrackSelectionParameters().disabledTrackTypes.isEmpty()) return;
        SharedPreferences.Editor e = gouts.edit().putString("texte", texte);
        if (son != null) e.putString("son", son);
        e.apply();
    }

    private final Runnable battement = new Runnable() {
        @Override
        public void run() {
            if (lecteur == null) return;
            if (lecteur.isPlaying()) {
                noter();
                if (System.currentTimeMillis() - dernierEnvoi > 45000) envoyer();
            }
            horloge.postDelayed(this, 5000);
        }
    };

    private void noter() {
        MediaItem item = lecteur == null ? null : lecteur.getCurrentMediaItem();
        if (item != null && lecteur.getDuration() != C.TIME_UNSET) {
            Positions.noter(this, item.mediaId, lecteur.getCurrentPosition(), lecteur.getDuration(), demande.optString("appareil"));
        }
    }

    private void envoyer() {
        dernierEnvoi = System.currentTimeMillis();
        Positions.envoyer(this, demande);
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        if (e.getAction() == KeyEvent.ACTION_DOWN && lecteur != null && lecteur.getPlayerError() != null
                && (e.getKeyCode() == KeyEvent.KEYCODE_DPAD_CENTER || e.getKeyCode() == KeyEvent.KEYCODE_ENTER)) {
            reessayer();
            return true;
        }
        if (e.getKeyCode() == KeyEvent.KEYCODE_BACK) {
            if (e.getAction() == KeyEvent.ACTION_UP) { if (vue.isControllerFullyVisible() && lecteur != null && lecteur.isPlaying()) vue.hideController(); else finish(); }
            return true;
        }
        return vue.dispatchKeyEvent(e) || super.dispatchKeyEvent(e);
    }

    private void reessayer() {
        nommer(lecteur.getCurrentMediaItem());
        lecteur.prepare();
        lecteur.play();
    }

    @Override
    protected void onSaveInstanceState(Bundle b) {
        super.onSaveInstanceState(b);
        b.putInt("rang", depart);
        b.putLong("position", position);
    }

    /** Télé éteinte, retour à l'accueil, autre app : la position part tout de suite. */
    @Override
    protected void onStop() {
        horloge.removeCallbacks(battement);
        if (lecteur != null) {
            noter();
            envoyer();
            depart = lecteur.getCurrentMediaItemIndex();
            position = lecteur.getCurrentPosition();
            vue.setPlayer(null);
            lecteur.release();
            lecteur = null;
        }
        super.onStop();
    }
}
