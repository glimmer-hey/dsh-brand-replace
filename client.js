/**
 * Brand replacement plugin — client half.
 *
 * Replaces the sidebar brand text (`sidebar.brand.name`) with your own text or
 * image. The whale mark (`sidebar.brand.mark`) is left untouched.
 *
 * Single-panel settings: fill in text, and/or upload images. Whatever is empty
 * falls back to the host default, so clearing everything restores the stock look.
 * Nothing is sent anywhere; no Host permission is needed.
 */
(() => {
  const PLUGIN_ID = "dsh-brand-replace";
  const STYLE_ID = PLUGIN_ID + "-style";
  const STORAGE_KEY = PLUGIN_ID + ".config.v3";
  const LEGACY_KEYS = [PLUGIN_ID + ".config.v2", PLUGIN_ID + ".config.v1"];

  let React = null;
  const h = (type, props, ...children) => React.createElement(type, props, ...children);

  /* ---------------- configuration ---------------- */

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  let cache = null;
  let writeTimer = null;
  const listeners = new Set();

  function normalize(raw) {
    const s = raw && typeof raw === "object" ? raw : {};
    const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
    const str = (v) => (typeof v === "string" ? v : "");
    return {
      text: str(s.text),
      darkImg: str(s.darkImg),
      lightImg: str(s.lightImg),
      height: clamp(num(s.height, 24), 12, 48),
      gap: clamp(num(s.gap, 10), 0, 80)
    };
  }

  function getConfig() {
    if (!cache) {
      let raw = {};
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          raw = JSON.parse(saved);
        } else {
          LEGACY_KEYS.forEach((k) => { try { window.localStorage.removeItem(k); } catch (e) {} });
        }
      } catch (e) { raw = {}; }
      cache = normalize(raw);
    }
    return cache;
  }

  /** 图片优先于文字；两者都为空即不接管，使用宿主默认。 */
  function effective(cfg) {
    const hasImage = !!(cfg.darkImg || cfg.lightImg);
    const hasText = cfg.text.trim() !== "";
    return { hasImage: hasImage, hasText: hasText, active: hasImage || hasText };
  }

  function emit() {
    listeners.forEach((fn) => { try { fn(); } catch (e) {} });
  }

  function flush() {
    if (writeTimer !== null) { clearTimeout(writeTimer); writeTimer = null; }
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache)); } catch (e) {}
  }

  /** 界面立即刷新，落盘延迟 200 ms，避免连续输入时反复写入整份配置。 */
  function update(patch) {
    cache = Object.assign({}, getConfig(), patch);
    if (writeTimer !== null) clearTimeout(writeTimer);
    writeTimer = setTimeout(function () { writeTimer = null; flush(); }, 200);
    emit();
  }

  function reset() {
    cache = normalize({});
    if (writeTimer !== null) { clearTimeout(writeTimer); writeTimer = null; }
    try { window.localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    emit();
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  }

  /* ---------------- styles ---------------- */

  const CSS = [
    "[data-br-img]{height:var(--br-h,24px);width:auto;max-width:none;max-height:none;display:block;object-fit:contain;user-select:none;pointer-events:none;margin-left:var(--br-gap,10px);}",
    "[data-br-img][data-br-tone=dark]{display:none;}",
    "body[data-ds-dark-theme] [data-br-img][data-br-tone=dark]{display:block;}",
    "body[data-ds-dark-theme] [data-br-img][data-br-tone=light]{display:none;}",
    "[data-br-text]{height:var(--br-h,24px);line-height:var(--br-h,24px);font-size:calc(var(--br-h,24px) * .78);font-weight:700;letter-spacing:.02em;white-space:nowrap;margin-left:var(--br-gap,10px);color:var(--dsw-alias-label-primary);display:inline-block;}"
  ].join("\n");

  function ensureStyle() {
    if (typeof document === "undefined") return;
    if (document.getElementById(STYLE_ID)) return;
    const el = document.createElement("style");
    el.id = STYLE_ID;
    el.textContent = CSS;
    (document.head || document.documentElement).appendChild(el);
  }

  /* ---------------- sidebar brand ---------------- */

  function Brand() {
    const [cfg, setCfg] = React.useState(getConfig());
    React.useEffect(() => subscribe(() => setCfg(getConfig())), []);
    ensureStyle();

    const state = effective(cfg);
    const wrap = {
      display: "inline-flex",
      alignItems: "center",
      minWidth: 0,
      "--br-h": cfg.height + "px",
      "--br-gap": cfg.gap + "px"
    };

    if (state.hasImage) {
      // 只设置了一张时另一主题复用这一张，避免出现空白。
      const lightSrc = cfg.lightImg || cfg.darkImg;
      const darkSrc = cfg.darkImg || cfg.lightImg;
      return h("span", { style: wrap },
        h("img", { "data-br-img": "1", "data-br-tone": "light", src: lightSrc, alt: "", draggable: false }),
        h("img", { "data-br-img": "1", "data-br-tone": "dark", src: darkSrc, alt: "", draggable: false })
      );
    }
    if (state.hasText) {
      return h("span", { style: wrap }, h("span", { "data-br-text": "1" }, cfg.text));
    }
    return null;
  }

  /* ---------------- settings panel ---------------- */

  const S = {
    page: { display: "flex", flexDirection: "column", gap: "22px", padding: "16px 20px 28px", maxWidth: "720px" },
    group: { display: "flex", flexDirection: "column", gap: "8px" },
    label: { fontSize: "13px", fontWeight: 600, color: "var(--dsw-alias-label-primary)" },
    hint: { fontSize: "12px", lineHeight: "18px", color: "var(--dsw-alias-label-secondary)" },
    row: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" },
    btn: { fontSize: "13px", lineHeight: "20px", padding: "5px 12px", borderRadius: "8px", border: "0.5px solid var(--dsw-alias-border-l2)", background: "transparent", color: "var(--dsw-alias-label-primary)", cursor: "pointer" },
    input: { fontSize: "13px", lineHeight: "20px", padding: "6px 10px", minWidth: "280px", borderRadius: "8px", border: "0.5px solid var(--dsw-alias-border-l2)", background: "var(--dsw-alias-bg-base)", color: "var(--dsw-alias-label-primary)", outline: "none" },
    preview: { display: "flex", gap: "12px", flexWrap: "wrap" },
    pvBox: { display: "flex", alignItems: "center", gap: "4px", padding: "10px 16px", borderRadius: "8px", border: "0.5px solid var(--dsw-alias-border-l2)", minWidth: "210px" },
    thumb: { width: "110px", height: "38px", borderRadius: "6px", border: "0.5px solid var(--dsw-alias-border-l2)", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" },
    slider: { width: "320px" },
    divider: { height: "0.5px", background: "var(--dsw-alias-border-l2)", margin: "2px 0" }
  };

  function Thumb(props) {
    return h("div", { style: Object.assign({ background: props.dark ? "#1b1b1c" : "#f5f5f5" }, S.thumb) },
      props.src
        ? h("img", { src: props.src, alt: "", style: { maxHeight: "26px", maxWidth: "100px", objectFit: "contain" } })
        : h("span", { style: { fontSize: "11px", color: props.dark ? "#8a8a8a" : "#999" } }, "未设置")
    );
  }

  function Settings() {
    const [cfg, setCfg] = React.useState(getConfig());
    const [busy, setBusy] = React.useState("");
    React.useEffect(() => subscribe(() => setCfg(getConfig())), []);

    function pick(tone, file) {
      if (!file) return;
      setBusy(tone);
      const reader = new FileReader();
      reader.onload = function () {
        const im = new Image();
        im.onload = function () {
          try {
            const targetH = clamp(Math.round(getConfig().height * 3), 72, 144);
            const w = Math.max(1, Math.round(im.width * (targetH / im.height)));
            const canvas = document.createElement("canvas");
            canvas.width = w;
            canvas.height = targetH;
            const ctx = canvas.getContext("2d");
            ctx.clearRect(0, 0, w, targetH);
            ctx.drawImage(im, 0, 0, w, targetH);
            let url = "";
            try { url = canvas.toDataURL("image/webp", 0.92); } catch (e) { url = ""; }
            if (!url || url.indexOf("data:image/") !== 0) {
              try { url = canvas.toDataURL("image/png"); } catch (e) { url = ""; }
            }
            if (url) update(tone === "dark" ? { darkImg: url } : { lightImg: url });
          } catch (e) {}
          setBusy("");
        };
        im.onerror = function () { setBusy(""); };
        im.src = reader.result;
      };
      reader.onerror = function () { setBusy(""); };
      reader.readAsDataURL(file);
    }

    function picker(tone, text) {
      const id = PLUGIN_ID + "-pick-" + tone;
      return h("span", { style: { display: "inline-flex" } },
        h("input", {
          id: id, type: "file", accept: "image/*", style: { display: "none" },
          onChange: function (e) {
            const f = e.target.files && e.target.files[0];
            pick(tone, f);
            e.target.value = "";
          }
        }),
        h("label", { htmlFor: id, style: S.btn }, busy === tone ? "处理中…" : text)
      );
    }

    function imageRow(tone, title) {
      const src = tone === "dark" ? cfg.darkImg : cfg.lightImg;
      return h("div", { style: S.group },
        h("div", { style: S.hint }, title),
        h("div", { style: S.row },
          h(Thumb, { src: src, dark: tone === "dark" }),
          picker(tone, src ? "更换" : "选择图片"),
          src
            ? h("button", {
                type: "button", style: S.btn,
                onClick: function () { update(tone === "dark" ? { darkImg: "" } : { lightImg: "" }); }
              }, "清除")
            : null
        )
      );
    }

    function previewPane(dark) {
      const bg = dark ? "#171717" : "#f5f5f5";
      const fg = dark ? "#ffffff" : "#111111";
      const state = effective(cfg);
      let body;
      if (state.hasImage) {
        const src = dark ? (cfg.darkImg || cfg.lightImg) : (cfg.lightImg || cfg.darkImg);
        body = h("img", { src: src, alt: "", style: { height: cfg.height + "px", marginLeft: cfg.gap + "px" } });
      } else if (state.hasText) {
        body = h("span", { style: { marginLeft: cfg.gap + "px", color: fg, fontSize: Math.round(cfg.height * 0.78) + "px", fontWeight: 700, whiteSpace: "nowrap" } }, cfg.text);
      } else {
        body = h("span", { style: { marginLeft: cfg.gap + "px", color: fg, opacity: 0.55, fontSize: "15px", fontWeight: 600 } }, "宿主默认");
      }
      return h("div", { style: Object.assign({ background: bg }, S.pvBox) },
        h("span", { style: { color: fg, opacity: 0.85, fontSize: "16px", marginRight: "4px" } }, "\u25CF"),
        body
      );
    }

    const state = effective(cfg);

    return h("div", { style: S.page },

      h("div", { style: S.group },
        h("div", { style: S.label }, "文字"),
        h("input", {
          type: "text", value: cfg.text, placeholder: "留空则使用宿主默认品牌",
          style: S.input,
          onChange: function (e) { update({ text: e.target.value }); }
        })
      ),

      h("div", { style: S.divider }),

      h("div", { style: S.group },
        h("div", { style: S.label }, "图片"),
        h("div", { style: S.hint }, "上传后优先于文字；只设置一张时两个主题共用。透明背景建议 PNG 或 WebP。"),
        imageRow("dark", "深色主题用图（浅色字）"),
        imageRow("light", "浅色主题用图（深色字）")
      ),

      h("div", { style: S.divider }),

      h("div", { style: S.group },
        h("div", { style: S.label }, "高度：" + cfg.height + " px"),
        h("input", {
          type: "range", min: 12, max: 48, step: 1, value: cfg.height, style: S.slider,
          onChange: function (e) { update({ height: Number(e.target.value) }); }
        }),
        h("div", { style: S.label }, "与鲸鱼图标的间距：" + cfg.gap + " px"),
        h("input", {
          type: "range", min: 0, max: 80, step: 1, value: cfg.gap, style: S.slider,
          onChange: function (e) { update({ gap: Number(e.target.value) }); }
        })
      ),

      h("div", { style: S.divider }),

      h("div", { style: S.group },
        h("div", { style: S.label }, "预览"),
        h("div", { style: S.preview }, previewPane(true), previewPane(false)),
        h("div", { style: S.hint }, state.active
          ? "左为深色主题，右为浅色主题；改动立即生效。"
          : "当前未填文字或图片，使用宿主默认品牌；左为深色主题，右为浅色主题。")
      ),

      h("div", { style: S.row },
        h("button", { type: "button", style: S.btn, onClick: reset }, "恢复宿主默认")
      )
    );
  }

  /* ---------------- activation ---------------- */

  window.__ModuleLoader__.load({
    id: PLUGIN_ID,
    factory: (require2) => {
      React = require2("react");
      const exports = {};
      Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });

      exports.inject = ["slots"];
      exports.apply = function apply(ctx) {
        if (typeof window === "undefined") return;
        ensureStyle();

        // single 槽：与官方同 priority(0) 会抛错，priority:-1 才能成为活跃占用者。
        // 未填内容时不注册，外观保持宿主默认。
        ctx.slots.inject("sidebar.brand.name", () => {
          let dispose = null;
          let registered = false;
          const sync = () => {
            const want = effective(getConfig()).active;
            if (want === registered) return;
            if (registered && dispose) { dispose(); dispose = null; }
            registered = want;
            if (!want) return;
            try {
              dispose = ctx.slots.register(
                { name: "sidebar.brand.name", id: PLUGIN_ID + ".brand", priority: -1 },
                Brand
              );
            } catch (e) {
              registered = false;
              console.error("[brand-replace] register failed:", e);
            }
          };
          sync();
          const off = subscribe(sync);
          return () => {
            off();
            if (dispose) dispose();
          };
        });

        ctx.slots.inject("settings.section", () =>
          ctx.slots.register(
            { name: "settings.section", id: PLUGIN_ID, order: 46, label: "品牌替换" },
            Settings
          )
        );
      };

      return exports;
    }
  });
})();
