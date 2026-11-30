{{-- Duo outer / Split View densify — same breakpoints as Homepage custom.css --}}
<style>
/* Duo outer landscape / narrow phones — light densify */
@media (max-width: 600px) {
  body {
    padding-left: env(safe-area-inset-left, 0px);
    padding-right: env(safe-area-inset-right, 0px);
  }

  .primary-background {
    padding-inline: 0.5rem;
  }

  .header-links,
  .header-search {
    gap: 0.35rem;
  }

  .breadcrumbs {
    font-size: 0.85rem;
    line-height: 1.25;
    overflow-wrap: anywhere;
    word-break: break-word;
    padding-block: 0.35rem;
  }

  .page-content,
  .book-content,
  .entity-list,
  .content-wrap {
    padding-inline: 0.65rem;
  }

  .page-content h1,
  .book-content h1,
  .entity-header h1 {
    font-size: 1.35rem;
    line-height: 1.25;
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  .action-buttons,
  .button-group {
    gap: 0.35rem;
    flex-wrap: wrap;
  }
}

/* Duo outer portrait (~382) / Split View (~385) — compact layout */
@media (max-width: 420px) {
  .primary-background {
    padding-inline: 0.35rem;
    padding-block: 0.25rem;
  }

  .header-logo img,
  .logo-text {
    max-height: 1.75rem;
  }

  .breadcrumbs {
    font-size: 0.78rem;
    line-height: 1.2;
    padding-inline: 0.25rem;
    hyphens: auto;
  }

  .tri-layout-container,
  .tri-layout-mobile-tabs {
    gap: 0.25rem;
  }

  .tri-layout-sides,
  .sidebar,
  #sidebar {
    font-size: 0.85rem;
  }

  .page-content,
  .book-content,
  .entity-list,
  .content-wrap,
  .body-content {
    padding-inline: 0.45rem;
    padding-block: 0.5rem;
  }

  .page-content h1,
  .book-content h1,
  .entity-header h1 {
    font-size: 1.15rem;
    line-height: 1.2;
  }

  .page-content h2,
  .book-content h2 {
    font-size: 1.05rem;
  }

  .page-content p,
  .book-content p,
  .page-content li,
  .book-content li {
    font-size: 0.92rem;
    line-height: 1.4;
  }

  .entity-list-item,
  .book-list-item,
  .card {
    padding: 0.55rem 0.65rem;
  }

  .action-buttons .button,
  .button-group .button,
  .button.outline,
  .button {
    padding: 0.35rem 0.55rem;
    font-size: 0.8rem;
  }

  .toc-list,
  .chapter-list {
    padding-inline-start: 0.85rem;
  }

  /* Keep floating controls clear of fold / home indicator */
  .floating-links,
  .back-to-top {
    right: calc(0.5rem + env(safe-area-inset-right, 0px));
    bottom: calc(0.5rem + env(safe-area-inset-bottom, 0px));
  }
}
</style>
