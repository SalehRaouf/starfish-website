> [Tideline V9](tideline-v9/) is the current website and dashboard. The instructions below cover the previous Node deployment only.

# Star Fish — website + CMS

Star Fish boat trips and water sports website (navy and sand gold) with a full content management dashboard.

Start with **START-HERE.md**, then DEPLOYMENT.md.

Quick local preview (Node.js 24):

```
LOCAL_DEVELOPMENT=1 PUBLIC_ORIGIN=http://localhost:8080 HOST=127.0.0.1 PORT=8080 DATA_DIR=./data node server/start.mjs
LOCAL_DEVELOPMENT=1 PUBLIC_ORIGIN=http://localhost:8080 DATA_DIR=./data node server/manage.mjs init-owner you@example.com
```

Open the printed setup link, choose a password, then sign in at http://localhost:8080/login.
