# Changelog

## 0.1.1 (2026-11-30)

- Node version 1.1: Model is a resource locator. Pick from a searchable list, or type an ID. The list shows `auto` first, then the workspace's Routers, then the models, with their names. Version 1 nodes, saved with 0.1.0, keep their model dropdown; it now shows an HTTP error (for example on a wrong key) instead of an empty list.
- The credential's Base URL is required and is used trimmed and without trailing slashes everywhere. A model ID is trimmed too. An empty one is refused instead of falling back to api.openai.com.
- The X-Stav-Tags placeholder starts with "e.g.", as n8n's UX guidelines ask.

## 0.1.0 (2026-11-30)

- First release: the Stav API credential and the Stav Chat Model sub-node.
