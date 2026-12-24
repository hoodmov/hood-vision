package fr.hood.vision;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Base64;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.IOException;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Positions de lecture. Gardées sur la télé, et envoyées pendant le film dans le dépôt GitHub privé
 * pour que l'autre pièce reprenne au même endroit, même si cette télé est coupée brusquement.
 */
final class Positions {
    private static final String CLE = "progres";
    private static final long GARDE = 90L * 24 * 3600 * 1000;
    private static final ExecutorService ENVOIS = Executors.newSingleThreadExecutor();
    private static String sha;

    private Positions() { }

    private static SharedPreferences boite(Context c) {
        return c.getSharedPreferences("positions", Context.MODE_PRIVATE);
    }

    static synchronized JSONObject tout(Context c) {
        try {
            return new JSONObject(boite(c).getString(CLE, "{}"));
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    static synchronized void noter(Context c, String id, long positionMs, long dureeMs, String appareil) {
        if (dureeMs <= 0 || positionMs < 5000) return;
        double p = positionMs / 1000.0, d = dureeMs / 1000.0;
        try {
            JSONObject t = tout(c);
            // Mêmes règles que l'interface : fini à 95 %, ou à moins de 2 minutes de la fin.
            t.put(id, new JSONObject().put("p", Math.round(p)).put("d", Math.round(d))
                    .put("f", p > d * 0.95 || (d > 1200 && d - p < 120) ? 1 : 0).put("a", appareil).put("m", System.currentTimeMillis()));
            for (Iterator<String> i = t.keys(); i.hasNext(); ) {
                if (System.currentTimeMillis() - t.getJSONObject(i.next()).optLong("m") > GARDE) i.remove();
            }
            boite(c).edit().putString(CLE, t.toString()).apply();
        } catch (JSONException e) {
            // Une position illisible ne doit jamais gêner la lecture.
        }
    }

    static void envoyer(Context contexte, JSONObject demande) {
        String depot = demande.optString("depot"), jeton = demande.optString("jeton"), fichier = demande.optString("fichier");
        if (depot.isEmpty() || jeton.isEmpty() || fichier.isEmpty()) return;
        Context c = contexte.getApplicationContext();
        ENVOIS.execute(() -> {
            String lien = "https://api.github.com/repos/" + depot + "/contents/" + fichier;
            try {
                String texte = new JSONObject().put(CLE, tout(c)).toString();
                for (int essai = 0; essai < 3; essai++) {
                    if (sha == null) sha = lireSha(lien, jeton);
                    JSONObject corps = new JSONObject().put("message", "Position de lecture")
                            .put("content", Base64.encodeToString(texte.getBytes(StandardCharsets.UTF_8), Base64.NO_WRAP));
                    if (!sha.isEmpty()) corps.put("sha", sha);
                    HttpURLConnection h = github(lien, jeton);
                    try {
                        h.setRequestMethod("PUT");
                        h.setDoOutput(true);
                        h.setRequestProperty("Content-Type", "application/json");
                        try (OutputStream s = h.getOutputStream()) { s.write(corps.toString().getBytes(StandardCharsets.UTF_8)); }
                        int code = h.getResponseCode();
                        if (code == 200 || code == 201) {
                            sha = new JSONObject(Reseau.lire(h.getInputStream())).getJSONObject("content").getString("sha");
                            return;
                        }
                        sha = null; // fichier modifié entre-temps : on relit sa version puis on recommence
                        if (code != 409 && code != 422) return;
                    } finally {
                        h.disconnect();
                    }
                }
            } catch (IOException | JSONException e) {
                sha = null; // pas de réseau : la prochaine position repartira avec
            }
        });
    }

    private static HttpURLConnection github(String lien, String jeton) throws IOException {
        HttpURLConnection h = Reseau.ouvrir(lien);
        h.setReadTimeout(15000);
        h.setRequestProperty("Authorization", "Bearer " + jeton);
        h.setRequestProperty("Accept", "application/vnd.github+json");
        return h;
    }

    private static String lireSha(String lien, String jeton) throws IOException, JSONException {
        HttpURLConnection h = github(lien, jeton);
        try {
            return h.getResponseCode() == 200 ? new JSONObject(Reseau.lire(h.getInputStream())).getString("sha") : "";
        } finally {
            h.disconnect();
        }
    }
}
