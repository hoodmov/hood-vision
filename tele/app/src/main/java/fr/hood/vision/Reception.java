package fr.hood.vision;

import android.content.res.AssetManager;

import java.io.BufferedInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Collections;
import java.util.function.Consumer;

/**
 * Petite page web servie par la télé sur le réseau de la maison, le temps d'envoyer la playlist depuis un téléphone.
 * L'adresse contient un code tiré au hasard : sans avoir vu l'écran de la télé, on ne peut rien envoyer.
 */
final class Reception {
    private static final int MAXIMUM = 60 << 20;
    private final ServerSocket ecoute;
    private final String code;
    private final byte[] formulaire;
    private final Consumer<String> surEnvoi;

    Reception(AssetManager assets, Consumer<String> surEnvoi) throws IOException {
        this.surEnvoi = surEnvoi;
        try (InputStream e = assets.open("envoi.html")) { formulaire = Reseau.lire(e).getBytes(StandardCharsets.UTF_8); }
        String lettres = "abcdefghjkmnpqrstuvwxyz23456789";
        SecureRandom hasard = new SecureRandom();
        StringBuilder s = new StringBuilder();
        for (int i = 0; i < 6; i++) s.append(lettres.charAt(hasard.nextInt(lettres.length())));
        code = s.toString();
        ServerSocket libre;
        try { libre = new ServerSocket(8080); } catch (IOException occupe) { libre = new ServerSocket(0); }
        ecoute = libre;
        Thread t = new Thread(this::servir, "reception");
        t.setDaemon(true);
        t.start();
    }

    String adresse() throws IOException {
        for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
            if (!n.isUp() || n.isLoopback()) continue;
            for (InetAddress a : Collections.list(n.getInetAddresses())) {
                if (a instanceof Inet4Address && a.isSiteLocalAddress()) return "http://" + a.getHostAddress() + ":" + ecoute.getLocalPort() + "/" + code;
            }
        }
        throw new IOException("La télé n'est pas connectée au réseau.");
    }

    void fermer() {
        try { ecoute.close(); } catch (IOException e) { /* déjà fermée */ }
    }

    private void servir() {
        int rates = 0;
        while (!ecoute.isClosed()) {
            try (Socket s = ecoute.accept()) {
                s.setSoTimeout(20000);
                if (!traiter(s) && ++rates > 200) fermer(); // quelqu'un essaie des codes au hasard
            } catch (IOException e) {
                // Connexion coupée par le téléphone, ou service fermé.
            }
        }
    }

    private boolean traiter(Socket s) throws IOException {
        InputStream e = new BufferedInputStream(s.getInputStream());
        String[] demande = ligne(e).split(" ");
        int taille = 0;
        for (String l; !(l = ligne(e)).isEmpty(); ) {
            if (l.toLowerCase().startsWith("content-length:")) taille = Integer.parseInt(l.substring(15).trim());
        }
        if (demande.length < 2 || !demande[1].equals("/" + code)) { repondre(s, "404 Not Found", "Adresse inconnue.".getBytes(StandardCharsets.UTF_8)); return false; }
        if (demande[0].equals("GET")) { repondre(s, "200 OK", formulaire); return true; }
        if (!demande[0].equals("POST") || taille <= 0 || taille > MAXIMUM) { repondre(s, "400 Bad Request", new byte[0]); return true; }
        byte[] corps = new byte[taille];
        for (int lu = 0, n; lu < taille; lu += n) if ((n = e.read(corps, lu, taille - lu)) < 0) throw new IOException("envoi interrompu");
        repondre(s, "200 OK", "ok".getBytes(StandardCharsets.UTF_8));
        surEnvoi.accept(new String(corps, StandardCharsets.UTF_8));
        return true;
    }

    private static String ligne(InputStream e) throws IOException {
        StringBuilder s = new StringBuilder();
        for (int c; (c = e.read()) >= 0 && c != '\n'; ) {
            if (c != '\r') s.append((char) c);
            if (s.length() > 8192) throw new IOException("ligne trop longue");
        }
        return s.toString();
    }

    private static void repondre(Socket s, String statut, byte[] corps) throws IOException {
        OutputStream o = s.getOutputStream();
        o.write(("HTTP/1.1 " + statut + "\r\nContent-Type: text/html; charset=utf-8\r\nContent-Length: " + corps.length
                + "\r\nCache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.UTF_8));
        o.write(corps);
        o.flush();
    }
}
