package fr.hood.vision;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.KeyEvent;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.IOException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Écran principal : affiche l'interface web embarquée et lui donne accès à la télé. */
public class Accueil extends Activity {
    private static final String ORIGINE = "https://appassets.androidplatform.net/";
    private final ExecutorService taches = Executors.newCachedThreadPool();
    private WebView page;
    private Reception reception;
    private boolean prete;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle etat) {
        super.onCreate(etat);
        File playlist = new File(getCacheDir(), "playlist");
        playlist.mkdirs();
        WebViewAssetLoader fichiers = new WebViewAssetLoader.Builder()
                .addPathHandler("/playlist/", new WebViewAssetLoader.InternalStoragePathHandler(this, playlist))
                .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        page = new WebView(this);
        page.setBackgroundColor(Color.rgb(0x0D, 0x10, 0x16));
        WebSettings r = page.getSettings();
        r.setJavaScriptEnabled(true);
        r.setDomStorageEnabled(true);
        r.setAllowFileAccess(false);
        r.setAllowContentAccess(false);
        r.setMediaPlaybackRequiresUserGesture(false);
        r.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW); // affiches de la playlist servies en http
        page.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest d) {
                return fichiers.shouldInterceptRequest(d.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest d) {
                return !d.getUrl().toString().startsWith(ORIGINE); // seule l'interface embarquée a le droit de s'ouvrir ici
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                prete = true;
            }
        });
        page.addJavascriptInterface(new Pont(), "Tele");
        setContentView(page);
        page.requestFocus();
        page.loadUrl(ORIGINE + "web/index.html");
    }

    private void js(String code) {
        runOnUiThread(() -> { if (page != null) page.evaluateJavascript(code, null); });
    }

    private void repondre(String id, boolean ok, String valeur) {
        js("window.surTele(" + JSONObject.quote(id) + "," + ok + "," + JSONObject.quote(valeur) + ")");
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        if (e.getKeyCode() == KeyEvent.KEYCODE_DPAD_CENTER) { // le bouton OK de la télécommande vaut Entrée
            e = new KeyEvent(e.getDownTime(), e.getEventTime(), e.getAction(), KeyEvent.KEYCODE_ENTER, e.getRepeatCount(), e.getMetaState(), e.getDeviceId(), e.getScanCode(), e.getFlags(), e.getSource());
        }
        if (e.getKeyCode() == KeyEvent.KEYCODE_BACK) {
            if (e.getAction() == KeyEvent.ACTION_UP && !e.isCanceled()) {
                page.evaluateJavascript("!!(window.hoodvisionRetour && window.hoodvisionRetour())", r -> { if (!"true".equals(r)) finish(); });
            }
            return true;
        }
        return super.dispatchKeyEvent(e);
    }

    @Override
    protected void onResume() {
        super.onResume();
        page.onResume();
        if (prete) js("window.surReprise && window.surReprise()");
    }

    @Override
    protected void onPause() {
        page.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (reception != null) reception.fermer();
        taches.shutdownNow();
        page.destroy();
        page = null;
        super.onDestroy();
    }

    /** Ce que l'interface peut demander à la télé. */
    private final class Pont {
        /** Télécharge la playlist sans les restrictions d'un navigateur, puis rend l'adresse locale du fichier. */
        @JavascriptInterface
        public void telecharger(String id, String lien) {
            taches.execute(() -> {
                try {
                    File f = new File(new File(getCacheDir(), "playlist"), "playlist.m3u");
                    Reseau.telecharger(lien, f, 60L << 20);
                    repondre(id, true, ORIGINE + "playlist/playlist.m3u");
                } catch (IOException e) {
                    repondre(id, false, e.getMessage() == null ? "La playlist est injoignable." : e.getMessage());
                }
            });
        }

        @JavascriptInterface
        public void jouer(String demande) {
            runOnUiThread(() -> startActivity(new Intent(Accueil.this, Lecteur.class).putExtra("demande", demande)));
        }

        @JavascriptInterface
        public String progressions() {
            return Positions.tout(Accueil.this).toString();
        }

        @JavascriptInterface
        public String nomAppareil() {
            String nom = Settings.Global.getString(getContentResolver(), "device_name");
            return nom == null || nom.isEmpty() ? Build.MODEL : nom;
        }

        /** Ouvre la page qui reçoit la playlist envoyée par le téléphone. */
        @JavascriptInterface
        public String reception() {
            JSONObject r = new JSONObject();
            try {
                if (reception == null) reception = new Reception(getAssets(), json -> js("window.surReception && window.surReception(" + JSONObject.quote(json) + ")"));
                r.put("adresse", reception.adresse());
            } catch (IOException | JSONException e) {
                try { r.put("adresse", ""); } catch (JSONException impossible) { /* clé non nulle */ }
            }
            return r.toString();
        }
    }
}
