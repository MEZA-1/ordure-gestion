# Application mobile

Application mobile native basée sur HTML, CSS, JavaScript et Capacitor. Les écrans et les messages destinés aux utilisateurs sont en français.

## Développement local

```sh
npm ci
npm run android:add
npm run android:sync
```
MERCI
Ouvrez ensuite `android/` avec Android Studio ou lancez `android/gradlew assembleDebug` depuis une machine équipée d’un JDK et du SDK Android. Le dossier `android/` est généré et ignoré par Git.

Pour prévisualiser l’interface dans un navigateur, servez `www/` avec un serveur HTTP local.

## APK avec GitHub Actions

Le workflow `.github/workflows/android-apk.yml` génère un APK de débogage à chaque push ou pull request, et peut également être lancé manuellement depuis l’onglet **Actions** de GitHub. Après l’exécution, téléchargez l’artefact **gestion-ordures-debug-apk**.

Cet APK sert aux tests et n’est pas signé pour une publication sur le Play Store.
