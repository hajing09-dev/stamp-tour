/* Load after config.js and the locale resources, before the screen scripts. */
(() => {
  "use strict";
  const config = window.APP_CONFIG || {};
  const catalogs = window.STAMP_TOUR_MESSAGES || {};
  const fallback = catalogs.ko || {};
  const locale = Object.hasOwn(catalogs, config.locale) ? config.locale : "ko";
  const selected = catalogs[locale] || fallback;
  const read = (source, path) => path.split(".").reduce(
    (value, key) => value && Object.hasOwn(value, key) ? value[key] : undefined,
    source,
  );

  function section(path) {
    return { ...read(fallback, path), ...read(selected, path), ...read(config, path) };
  }

  function get(path, values = {}) {
    const template = [read(config, path), read(selected, path), read(fallback, path)]
      .find(value => typeof value === "string");
    return (template ?? path).replace(/\{([A-Za-z][\w]*)\}/g, (token, key) =>
      Object.hasOwn(values, key) ? String(values[key]) : token,
    );
  }

  window.StampTourText = { get, section, locale };
  if (window.document) window.document.documentElement.lang = locale;
})();
