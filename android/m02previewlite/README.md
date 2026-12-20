# WindStars M02 independent mini preview host
This is an Android 9+ preview, package `art.windstars.realm.m02previewlite`. It does not cover or update another installed build. Its two non-exported scene activities use independent processes and WebView profiles. The launcher menu is the only exported component.
   
The offline host serves local bytes only, from a per-mode exact SHA-256 inventory at the reserved Android asset origin. It seeds only blank isolated profiles, with the previously accepted synthetic start for each mode. No official save, backup, network permission, file bridge, or broad debugging surface is included. The two mini-preview routes are independent; their presence does not demonstrate network-wide physical connectivity.

Build the Java 8 host with ECJ and D8 against SDK 35 minimum 28, compile the resources and link the separate manifest using AAPT2. Use `assemble.py` with the previously verified original independent preview as the seed source and each fully tested mini scene directory plus its pinned canonical inventory SHA-256. The artifact should preserve every game asset byte. Align and verify the final APK only with a dedicated mini-preview testing identity.

Android device/runtime checks must be recorded separately from desktop browser smoke and static APK checks. Do not put APKs, private game assets, keys or passwords in the source repository.
