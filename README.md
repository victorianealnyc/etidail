# DAIL standalone website

A static website for the Database of AI Litigation. The Home and Opinions pages use the same live public Caspio DataPages as the current GW site. Case and opinion detail links stay on the preview; each detail page has an original-site link. There is no database copy or write access, and the domain is not configured.

## Researcher access

The Researchers link opens the Caspio-hosted dashboard. Caspio prompts for the existing researcher login before showing any edit links. No edit endpoints or credentials are stored in this repository.

## Preview locally

From the repository folder, run `python3 -m http.server 8000 --bind 127.0.0.1` and open http://127.0.0.1:8000/ in your browser. An internet connection is needed for the Caspio records. Do not open the files directly as `file://`; an HTTP origin is needed by the embedded searches.

The preview includes a `noindex, nofollow` directive. That is not an access control setting. The preview can be hosted on GitHub Pages. Keep `etidail.com` disconnected until the owner approves the production launch.

## Sources

- [Current Cases page](https://blogs.gwu.edu/law-eti/ai-litigation-database/)
- [Current Opinions page](https://blogs.gwu.edu/law-eti/opinions-database/)
- [Ethical Tech Initiative](https://blogs.gwu.edu/law-eti/)
