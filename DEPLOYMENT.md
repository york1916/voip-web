# Deployment notes

The public folder currently contains a profile photo, a billing image (`assets/images/facture.jpg`), and a linked research document (`assets/PON_recherche.docx`). Review those files before making the site public. The GitHub Pages workflow and Firebase Hosting config publish the contents of `public/`.

## GitHub Pages
1. Put this project in a GitHub repository and enable Pages with GitHub Actions as the build source.
2. Run the **Deploy static site to GitHub Pages** workflow from the Actions tab.
3. The workflow publishes only `public/`.

GitHub Pages serves `404.html` for unknown paths. Express `/user/:user_name` works locally; on GitHub Pages, the custom 404 document renders a user page for `/user/{user_name}`, but the HTTP status remains 404 because GitHub Pages is static.

## Firebase Hosting
1. Install Firebase CLI and sign in (`npm install -g firebase-tools`, then `firebase login`).
2. From this project folder run `firebase use --add` and select your Firebase project.
3. Run `firebase deploy --only hosting`.

The `firebase.json` rewrite serves `user.html` at `/user/{user_name}`. Static hosting does not run `app.js`; contact submissions are saved only when the Express backend is running and connected to MongoDB. Keep the MongoDB URI in the backend `.env` file. Do not put it in frontend files or commit it.

## Nginx on a local Linux VM
From the project folder on the VM, copy the website files and Nginx config into place:

```sh
sudo mkdir -p /var/www/voip-web
sudo cp -r public/. /var/www/voip-web/
sudo cp deploy/nginx/voip-web.conf /etc/nginx/sites-available/voip-web
sudo ln -s /etc/nginx/sites-available/voip-web /etc/nginx/sites-enabled/voip-web
sudo nginx -t
sudo systemctl reload nginx
```

The Nginx configuration serves static files, uses `user.html` for `/user/{user_name}`, and serves `404.html` for missing files. Nginx serves the frontend only; run the Node/Express backend separately if you want MongoDB-backed contact submissions.