# Deploy

1. A merge to `main` runs `.github/workflows/build-image.yml`, which builds the Docker image on GitHub and pushes it to `ghcr.io/ahmedtalaat2/yellowstone`.
2. The workflow then commits "Deploy image <sha>", pinning the new digest in `Dockerfile.fast`.
3. That push fires the GitHub webhook to Coolify (port 8000 on the VPS), and Coolify pulls the image (~25 s).

## Firewall

The Hostinger VPS firewall opens port 8000 only to GitHub's webhook IPv4 ranges (the `hooks` list at https://api.github.com/meta). If GitHub changes those ranges, step 3 stops silently: the "Deploy image" commit appears but the site keeps the old build. Update the rules from that list, then push any commit (a change to a `.md` file redeploys without a rebuild).
