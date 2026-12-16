/**
 * Brand replacement plugin — client half.
 *
 * Replaces the sidebar brand text (`sidebar.brand.name`) with your own text or
 * image. The whale mark (`sidebar.brand.mark`) is left untouched.
 *
 * Configuration lives in the browser (localStorage) and is edited through
 * Settings → Brand. Nothing is sent anywhere; no Host permission is needed.
 */
(() => {
  const PLUGIN_ID = "dsh-brand-replace";
  const STYLE_ID = PLUGIN_ID + "-style";
  const STORAGE_KEY = PLUGIN_ID + ".config.v2";
  const DEFAULT_TEXT = "DeepSeek";
  const MODES = ["native", "text", "image"];

  let React = null;
  const h = (type, props, ...children) => React.createElement(type, props, ...children);

  /* ---------------- configuration ---------------- */

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  let cache = null;
  const listeners = new Set();

  function normalize(raw) {
    const s = raw && typeof raw === "object" ? raw : {};
    const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
    const str = (v) => (typeof v === "string" ? v : "");
    return {
      mode: MODES.indexOf(s.mode) >= 0 ? s.mode : "native",
      text: str(s.text) || DEFAULT_TEXT,
      darkImg: str(s.darkImg),
      lightImg: str(s.lightImg),
      height: clamp(num(s.height, 24), 12, 48),
      gap: clamp(num(s.gap, 10), 0, 80)
    };
  }

  function getConfig() {
    if (!cache) {
      let raw = {};
      try { raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}"); } catch (e) { raw = {}; }
      cache = normalize(raw);
    }
    return cache;
  }

  function emit() {
    listeners.forEach((fn) => { try { fn(); } catch (e) {} });
  }

  let writeTimer = null;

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

    const wrap = {
      display: "inline-flex",
      alignItems: "center",
      minWidth: 0,
      "--br-h": cfg.height + "px",
      "--br-gap": cfg.gap + "px"
    };

    // 两种主题各用一张图；只设置了一张时另一主题复用这一张，避免出现空白。
    const lightSrc = cfg.lightImg || cfg.darkImg;
    const darkSrc = cfg.darkImg || cfg.lightImg;
    const useText = cfg.mode === "text" || (cfg.mode === "image" && !lightSrc && !darkSrc);
    if (useText) {
      return h("span", { style: wrap }, h("span", { "data-br-text": "1" }, cfg.text));
    }

    return h("span", { style: wrap },
      h("img", { "data-br-img": "1", "data-br-tone": "light", src: lightSrc, alt: "", draggable: false }),
      h("img", { "data-br-img": "1", "data-br-tone": "dark", src: darkSrc, alt: "", draggable: false })
    );
  }

  /* ---------------- settings page ---------------- */

  const S = {
    page: { display: "flex", flexDirection: "column", gap: "20px", padding: "16px 20px 28px", maxWidth: "720px" },
    group: { display: "flex", flexDirection: "column", gap: "10px" },
    label: { fontSize: "13px", fontWeight: 600, color: "var(--dsw-alias-label-primary)" },
    hint: { fontSize: "12px", lineHeight: "18px", color: "var(--dsw-alias-label-secondary)" },
    row: { display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" },
    btn: { fontSize: "13px", lineHeight: "20px", padding: "5px 12px", borderRadius: "8px", border: "0.5px solid var(--dsw-alias-border-l2)", background: "transparent", color: "var(--dsw-alias-label-primary)", cursor: "pointer" },
    btnOn: { fontSize: "13px", lineHeight: "20px", padding: "5px 12px", borderRadius: "8px", border: "0.5px solid var(--dsw-alias-state-business-primary)", background: "var(--dsw-alias-state-business-primary)", color: "#fff", cursor: "pointer" },
    input: { fontSize: "13px", lineHeight: "20px", padding: "6px 10px", minWidth: "260px", borderRadius: "8px", border: "0.5px solid var(--dsw-alias-border-l2)", background: "var(--dsw-alias-bg-base)", color: "var(--dsw-alias-label-primary)", outline: "none" },
    preview: { display: "flex", gap: "12px", flexWrap: "wrap" },
    pvBox: { display: "flex", alignItems: "center", gap: "4px", padding: "10px 16px", borderRadius: "8px", border: "0.5px solid var(--dsw-alias-border-l2)", minWidth: "210px" },
    thumb: { width: "120px", height: "40px", borderRadius: "6px", border: "0.5px solid var(--dsw-alias-border-l2)", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }
  };

  function Thumb(props) {
    return h("div", { style: Object.assign({ background: props.dark ? "#1b1b1c" : "#f5f5f5" }, S.thumb) },
      props.src
        ? h("img", { src: props.src, alt: "", style: { maxHeight: "28px", maxWidth: "108px", objectFit: "contain" } })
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
      return h("div", { style: S.row },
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

    function modeBtn(mode, text) {
      return h("button", {
        type: "button",
        style: cfg.mode === mode ? S.btnOn : S.btn,
        onClick: function () { update({ mode: mode }); }
      }, text);
    }

    function previewPane(dark) {
      const bg = dark ? "#171717" : "#f5f5f5";
      const fg = dark ? "#ffffff" : "#111111";
      const src = dark ? cfg.darkImg : cfg.lightImg;
      const showText = cfg.mode === "text" || (cfg.mode === "image" && !cfg.lightImg && !cfg.darkImg);
      let body;
      if (cfg.mode === "native") {
        body = h("span", { style: { marginLeft: cfg.gap + "px", color: fg, fontSize: "15px", fontWeight: 600, letterSpacing: "1px" } }, "DeepSeek");
      } else if (showText) {
        body = h("span", { style: { marginLeft: cfg.gap + "px", color: fg, fontSize: Math.round(cfg.height * 0.78) + "px", fontWeight: 700, whiteSpace: "nowrap" } }, cfg.text);
      } else {
        body = h("img", { src: src, alt: "", style: { height: cfg.height + "px", marginLeft: cfg.gap + "px" } });
      }
      return h("div", { style: Object.assign({ background: bg }, S.pvBox) },
        h("span", { style: { color: fg, opacity: 0.85, fontSize: "16px", marginRight: "4px" } }, "\u25CF"),
        body
      );
    }

    return h("div", { style: S.page },

      h("div", { style: S.group },
        h("div", { style: S.label }, "显示内容"),
        h("div", { style: S.row },
          modeBtn("native", "跟随原生"),
          modeBtn("text", "文字"),
          modeBtn("image", "图片")
        ),
        h("div", { style: S.hint }, "「跟随原生」不修改任何外观，使用 DeepSeek Harness 自带的品牌样式。")
      ),

      cfg.mode === "text"
        ? h("div", { style: S.group },
            h("div", { style: S.label }, "文字内容"),
            h("input", {
              type: "text", value: cfg.text, placeholder: "例如 DeepSeek", style: S.input,
              onChange: function (e) { update({ text: e.target.value }); }
            }),
            h("div", { style: S.hint }, "文字颜色跟随主题自动切换，字号按下方高度等比缩放。")
          )
        : null,

      cfg.mode === "image"
        ? h("div", { style: S.group },
            h("div", { style: S.label }, "深色主题用图（浅色字）"),
            h("div", { style: S.row }, h(Thumb, { src: cfg.darkImg, dark: true }), picker("dark", "选择图片")),
            h("div", { style: S.label }, "浅色主题用图（深色字）"),
            h("div", { style: S.row }, h(Thumb, { src: cfg.lightImg, dark: false }), picker("light", "选择图片")),
            h("div", { style: S.hint }, "图片按当前高度自动压缩后保存在本机浏览器，不会上传。透明背景请用 PNG 或 WebP。")
          )
        : null,

      cfg.mode === "native"
        ? null
        : h("div", { style: S.group },
            h("div", { style: S.label }, "高度：" + cfg.height + " px"),
            h("input", {
              type: "range", min: 12, max: 48, step: 1, value: cfg.height, style: { width: "320px" },
              onChange: function (e) { update({ height: Number(e.target.value) }); }
            }),
            h("div", { style: S.label }, "与鲸鱼图标的间距：" + cfg.gap + " px"),
            h("input", {
              type: "range", min: 0, max: 80, step: 1, value: cfg.gap, style: { width: "320px" },
              onChange: function (e) { update({ gap: Number(e.target.value) }); }
            })
          ),

      h("div", { style: S.group },
        h("div", { style: S.label }, "预览"),
        h("div", { style: S.preview }, previewPane(true), previewPane(false)),
        h("div", { style: S.hint }, "左为深色主题，右为浅色主题；改动立即生效。")
      ),

      h("div", { style: S.row },
        h("button", { type: "button", style: S.btn, onClick: reset }, "恢复默认（跟随原生）")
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

        // 继承 single 槽：与官方同为 priority 0 会抛错，priority:-1 才能成为活跃占用者。
        // 默认「跟随原生」时不注册，外观保持 DeepSeek Harness 原样。
        ctx.slots.inject("sidebar.brand.name", () => {
          let dispose = null;
          let registered = false;
          const sync = () => {
            const want = getConfig().mode !== "native";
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
