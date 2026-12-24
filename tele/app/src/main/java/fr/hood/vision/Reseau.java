package fr.hood.vision;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.net.UnknownHostException;

final class Reseau {
    private Reseau() { }

    static HttpURLConnection ouvrir(String lien) throws IOException {
        if (!lien.startsWith("http://") && !lien.startsWith("https://")) throw new IOException("Le lien doit commencer par http:// ou https://");
        HttpURLConnection c = (HttpURLConnection) new URL(lien).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(60000);
        c.setRequestProperty("User-Agent", "HoodVision/1.0 (Android TV)");
        return c;
    }

    static void telecharger(String lien, File cible, long maximum) throws IOException {
        HttpURLConnection c = null;
        try {
            for (int saut = 0; ; saut++) { // Java ne suit pas les redirections entre http et https
                c = ouvrir(lien);
                int code = c.getResponseCode();
                String vers = c.getHeaderField("Location");
                if (code < 300 || code > 399 || vers == null || saut > 5) break;
                lien = new URL(new URL(lien), vers).toString();
                c.disconnect();
            }
            if (c.getResponseCode() != 200) throw new IOException("Le serveur de la playlist répond par une erreur (code " + c.getResponseCode() + ").");
            File temporaire = new File(cible.getPath() + ".partiel");
            try (InputStream e = c.getInputStream(); OutputStream s = new FileOutputStream(temporaire)) {
                byte[] b = new byte[65536];
                long total = 0;
                for (int n; (n = e.read(b)) > 0; ) {
                    if ((total += n) > maximum) throw new IOException("Cette playlist est trop lourde.");
                    s.write(b, 0, n);
                }
            }
            if (!temporaire.renameTo(cible)) throw new IOException("Écriture impossible sur la télé.");
        } catch (UnknownHostException e) {
            throw new IOException("Serveur de la playlist introuvable. Vérifie le lien et le Wi-Fi.");
        } catch (SocketTimeoutException e) {
            throw new IOException("Le serveur de la playlist ne répond pas.");
        } finally {
            if (c != null) c.disconnect();
        }
    }

    static String lire(InputStream e) throws IOException {
        if (e == null) return "";
        ByteArrayOutputStream s = new ByteArrayOutputStream();
        byte[] b = new byte[16384];
        for (int n; (n = e.read(b)) > 0; ) s.write(b, 0, n);
        return s.toString("UTF-8");
    }
}
