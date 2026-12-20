package art.windstars.realm.m02preview;

import java.net.URI;

final class AssetPolicy {
    static final String ORIGIN = "https://appassets.androidplatform.net";
    static final String HOME = ORIGIN + "/index.html";
    static final String SEED = ORIGIN + "/__m02_preview_seed__.html";
    static final String YARD = "yard";
    static final String SHAFT = "shaft";

    static String profile(String mode) {
        if (YARD.equals(mode)) return "m02preview_yard";
        if (SHAFT.equals(mode)) return "m02preview_shaft";
        throw new IllegalArgumentException("Not a preview mode");
    }

    static boolean navigation(String url, boolean isMain) {
        return isMain && (HOME.equals(url) || SEED.equals(url));
    }

    static String resource(String url, String method) {
        if (!"GET".equals(method) || url == null || !url.startsWith(ORIGIN + "/")) return null;
        try {
            URI uri = URI.create(url);
            if (!"https".equals(uri.getScheme()) || !"appassets.androidplatform.net".equals(uri.getHost())
                || uri.getPort() != -1 || uri.getRawQuery() != null || uri.getRawFragment() != null
                || uri.getRawUserInfo() != null) return null;
            String p = uri.getRawPath();
            if (p == null || p.length() < 2 || p.length() > 512) return null;
            p = p.substring(1);
            if (!p.matches("[A-Za-z0-9._/-]+")) return null;
            for (String bit : p.split("/", -1)) {
                if (bit.isEmpty() || bit.equals(".") || bit.equals("..")) return null;
            }
            if (p.equals("sw.js") || p.equals("__windstars_installed_build.json")) return null;
            return p;
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }
}
