/**
 * Brand replacement plugin — client half.
 *
 * Replaces the sidebar brand text (`sidebar.brand.name`) with your own text or
 * image. The whale mark (`sidebar.brand.mark`) is left untouched.
 *
 * One panel: type text (with font options) and/or upload images (with a fit
 * option). Text and image share the same seat, so an image wins when both are
 * set; leave both empty to keep the host default. Nothing is sent anywhere.
 */
(() => {
  const PLUGIN_ID = "dsh-brand-replace";
  const STYLE_ID = PLUGIN_ID + "-style";
  const STORAGE_KEY = PLUGIN_ID + ".config.v5";
  const LEGACY_KEYS = [
    PLUGIN_ID + ".config.v4",
    PLUGIN_ID + ".config.v3",
    PLUGIN_ID + ".config.v2",
    PLUGIN_ID + ".config.v1"
  ];
  /** 宽度上限：侧边栏品牌位扣除鲸鱼图标后的常见可用宽度，允许超出以裁切。 */
  const MAX_WIDTH = 360;

  const FONT_FAMILIES = {
    host: "inherit",
    sans: 'system-ui, -apple-system, "PingFang SC", "Helvetica Neue", sans-serif',
    serif: 'Georgia, "Songti SC", "Times New Roman", serif',
    mono: 'ui-monospace, SFMono-Regular, Menlo, monospace'
  };
  const FIT_VALUES = ["contain", "fill", "cover"];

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
    const family = str(s.fontFamily);
    const fit = str(s.imgFit);
    const weight = num(s.fontWeight, 600);
    return {
      text: str(s.text),
      fontFamily: Object.prototype.hasOwnProperty.call(FONT_FAMILIES, family) ? family : "host",
      fontWeight: [400, 500, 600, 700].indexOf(weight) >= 0 ? weight : 600,
      italic: s.italic === true,
      darkImg: str(s.darkImg),
      lightImg: str(s.lightImg),
      imgFit: FIT_VALUES.indexOf(fit) >= 0 ? fit : "contain",
      // 0 = 自动（按高度等比），大于 0 时使用固定像素宽度。
      width: clamp(num(s.width, 0), 0, MAX_WIDTH),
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
          // 兼容迁移：当前键为空时，接管上一版里用户实际填过的内容，避免升级后设置丢失。
          for (const k of LEGACY_KEYS) {
            try {
              const legacy = window.localStorage.getItem(k);
              if (!legacy) continue;
              const parsed = JSON.parse(legacy);
              if (parsed && typeof parsed === "object" &&
                  (parsed.text || parsed.darkImg || parsed.lightImg)) {
                raw = parsed;
                break;
              }
            } catch (e) {}
          }
        }
      } catch (e) { raw = {}; }
      cache = normalize(raw);
      // 迁移完成后再清理旧键，避免下次重复读取。
      LEGACY_KEYS.forEach((k) => { try { window.localStorage.removeItem(k); } catch (e) {} });
    }
    return cache;
  }

  /** 图片优先于文字；两者都为空即不接管，使用宿主默认。 */
  function effective(cfg) {
    const hasImage = !!(cfg.darkImg || cfg.lightImg);
    const hasText = cfg.text.trim() !== "";
    return { hasImage: hasImage, hasText: hasText, active: hasImage || hasText };
  }

  function textStyle(cfg, color) {
    return {
      fontFamily: FONT_FAMILIES[cfg.fontFamily],
      fontWeight: cfg.fontWeight,
      fontStyle: cfg.italic ? "italic" : "normal",
      color: color
    };
  }

  /**
   * 品牌文字位是 inline-flex 收缩链，图片的百分比宽度没有参照，铺满必须靠固定像素宽度。
   * width = 0 时按高度等比；>0 时用该宽度作为框体，object-fit 才真正起作用。
   */
  function imgStyle(cfg) {
    return {
      height: cfg.height + "px",
      width: cfg.width > 0 ? cfg.width + "px" : "auto",
      maxWidth: "none",
      maxHeight: "none",
      objectFit: cfg.imgFit === "fill" ? "fill" : cfg.imgFit === "cover" ? "cover" : "contain",
      marginLeft: cfg.gap + "px"
    };
  }

  function emit() {
    listeners.forEach((fn) => { try { fn(); } catch (e) {} });
  }

  function flush() {
    if (writeTimer !== null) { clearTimeout(writeTimer); writeTimer = null; }
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache)); } catch (e) {}
  }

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
    "[data-br-img]{user-select:none;pointer-events:none;display:block;}",
    "[data-br-img][data-br-tone=dark]{display:none;}",
    "body[data-ds-dark-theme] [data-br-img][data-br-tone=dark]{display:block;}",
    "body[data-ds-dark-theme] [data-br-img][data-br-tone=light]{display:none;}",
    "[data-br-text]{height:var(--br-h,24px);line-height:var(--br-h,24px);font-size:calc(var(--br-h,24px) * .78);letter-spacing:.02em;white-space:nowrap;margin-left:var(--br-gap,10px);color:var(--dsw-alias-label-primary);display:inline-block;}"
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
      const lightSrc = cfg.lightImg || cfg.darkImg;
      const darkSrc = cfg.darkImg || cfg.lightImg;
      return h("span", { style: wrap },
        h("img", { "data-br-img": "1", "data-br-tone": "light", src: lightSrc, alt: "", draggable: false, style: imgStyle(cfg) }),
        h("img", { "data-br-img": "1", "data-br-tone": "dark", src: darkSrc, alt: "", draggable: false, style: imgStyle(cfg) })
      );
    }
    if (state.hasText) {
      return h("span", { style: wrap },
        h("span", { "data-br-text": "1", style: textStyle(cfg) }, cfg.text));
    }
    return null;
  }

  /* ---------------- settings panel ---------------- */

  const S = {
    page: { display: "flex", flexDirection: "column", gap: "22px", padding: "16px 20px 28px", maxWidth: "720px" },
    group: { display: "flex", flexDirection: "column", gap: "8px" },
    label: { fontSize: "13px", fontWeight: 600, color: "var(--dsw-alias-label-primary)" },
    sub: { fontSize: "12px", color: "var(--dsw-alias-label-secondary)" },
    hint: { fontSize: "12px", lineHeight: "18px", color: "var(--dsw-alias-label-secondary)" },
    warn: { fontSize: "12px", lineHeight: "18px", color: "var(--dsw-alias-state-warning-primary, #c98a00)" },
    row: { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" },
    btn: { fontSize: "12px", lineHeight: "18px", padding: "4px 10px", borderRadius: "7px", border: "0.5px solid var(--dsw-alias-border-l2)", background: "transparent", color: "var(--dsw-alias-label-primary)", cursor: "pointer" },
    btnOn: { fontSize: "12px", lineHeight: "18px", padding: "4px 10px", borderRadius: "7px", border: "0.5px solid var(--dsw-alias-state-business-primary)", background: "var(--dsw-alias-state-business-primary)", color: "#fff", cursor: "pointer" },
    input: { fontSize: "13px", lineHeight: "20px", padding: "6px 10px", minWidth: "280px", borderRadius: "8px", border: "0.5px solid var(--dsw-alias-border-l2)", background: "var(--dsw-alias-bg-base)", color: "var(--dsw-alias-label-primary)", outline: "none" },
    preview: { display: "flex", gap: "12px", flexWrap: "wrap" },
    pvBox: { display: "flex", alignItems: "center", gap: "4px", padding: "10px 16px", borderRadius: "8px", border: "0.5px solid var(--dsw-alias-border-l2)", minWidth: "240px", overflow: "hidden" },
    thumb: { width: "110px", height: "38px", borderRadius: "6px", border: "0.5px solid var(--dsw-alias-border-l2)", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" },
    slider: { width: "320px" },
    divider: { height: "0.5px", background: "var(--dsw-alias-border-l2)", margin: "2px 0" }
  };

  function Seg(props) {
    return h("div", { style: S.row },
      props.options.map((o) =>
        h("button", {
          key: String(o.value),
          type: "button",
          style: props.value === o.value ? S.btnOn : S.btn,
          onClick: function () { props.onChange(o.value); }
        }, o.label)
      )
    );
  }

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
        h("div", { style: S.sub }, title),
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

    /** 预览：未设置时按宿主真实的字号/字重/字距呈现，便于对比。 */
    function previewPane(dark) {
      const bg = dark ? "#171717" : "#f5f5f5";
      const fg = dark ? "#ffffff" : "#111111";
      const state = effective(cfg);
      let body;
      if (state.hasImage) {
        const src = dark ? (cfg.darkImg || cfg.lightImg) : (cfg.lightImg || cfg.darkImg);
        body = h("img", { src: src, alt: "", style: Object.assign({}, imgStyle(cfg)) });
      } else if (state.hasText) {
        body = h("span", {
          style: Object.assign(textStyle(cfg, fg), {
            marginLeft: cfg.gap + "px",
            fontSize: Math.round(cfg.height * 0.78) + "px",
            letterSpacing: "0.02em",
            whiteSpace: "nowrap"
          })
        }, cfg.text);
      } else {
        // 宿主默认：沿用侧边栏品牌名的字号 18px、字重 600、字距 0.04em。
        body = h("span", {
          style: {
            marginLeft: cfg.gap + "px",
            color: fg,
            fontSize: "18px",
            fontWeight: 600,
            letterSpacing: "0.04em",
            lineHeight: "24px",
            whiteSpace: "nowrap"
          }
        }, "DeepSeek");
      }
      return h("div", { style: Object.assign({ background: bg }, S.pvBox) },
        h("span", { style: { color: fg, opacity: 0.85, fontSize: "16px", marginRight: "4px", flex: "none" } }, "\u25CF"),
        body
      );
    }

    const state = effective(cfg);
    const fontOptions = [
      { value: "host", label: "跟随宿主" },
      { value: "sans", label: "无衬线" },
      { value: "serif", label: "衬线" },
      { value: "mono", label: "等宽" }
    ];
    const weightOptions = [
      { value: 400, label: "常规" },
      { value: 600, label: "半粗" },
      { value: 700, label: "粗体" }
    ];
    const fitOptions = [
      { value: "contain", label: "完整显示" },
      { value: "fill", label: "拉伸满铺" },
      { value: "cover", label: "等比满铺" }
    ];

    return h("div", { style: S.page },

      h("div", { style: S.group },
        h("div", { style: S.label }, "文字"),
        h("input", {
          type: "text", value: cfg.text, placeholder: "留空则使用宿主默认品牌",
          style: S.input,
          onChange: function (e) { update({ text: e.target.value }); }
        }),
        state.hasImage && !state.hasText
          ? h("div", { style: S.warn }, "已设置图片，品牌位显示图片；这里的文字不会生效。要显示文字请先清除图片。")
          : state.hasImage
            ? h("div", { style: S.warn }, "图片优先：这个位置的文字不会显示，清除图片后才会生效。")
            : null,
        h("div", { style: S.row },
          h("span", { style: S.sub }, "字体"),
          h(Seg, { value: cfg.fontFamily, options: fontOptions, onChange: function (v) { update({ fontFamily: v }); } })
        ),
        h("div", { style: S.row },
          h("span", { style: S.sub }, "字重"),
          h(Seg, { value: cfg.fontWeight, options: weightOptions, onChange: function (v) { update({ fontWeight: v }); } }),
          h("button", {
            type: "button", style: cfg.italic ? S.btnOn : S.btn,
            onClick: function () { update({ italic: !cfg.italic }); }
          }, "斜体")
        )
      ),

      h("div", { style: S.divider }),

      h("div", { style: S.group },
        h("div", { style: S.label }, "图片"),
        h("div", { style: S.hint }, "上传后优先于文字；只设置一张时两个主题共用。透明背景建议 PNG 或 WebP。"),
        imageRow("dark", "深色主题用图（浅色字）"),
        imageRow("light", "浅色主题用图（深色字）"),
        h("div", { style: S.row },
          h("span", { style: S.sub }, "填充"),
          h(Seg, { value: cfg.imgFit, options: fitOptions, onChange: function (v) { update({ imgFit: v }); } })
        ),
        h("div", { style: S.hint }, "完整显示＝保持比例不裁剪；拉伸满铺＝铺满设定宽度可能变形；等比满铺＝铺满设定宽度并裁掉超出部分。两者都需要下面的宽度大于「自动」。"),
        h("div", { style: S.label }, "宽度：" + (cfg.width > 0 ? cfg.width + " px" : "自动（按高度等比）")),
        h("input", {
          type: "range", min: 0, max: MAX_WIDTH, step: 4, value: cfg.width, style: S.slider,
          onChange: function (e) { update({ width: Number(e.target.value) }); }
        }),
        h("div", { style: S.hint }, "向左到底为自动；向右拉到 " + MAX_WIDTH + " px 可铺满整个品牌位。")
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
          : "当前未填文字或图片，界面使用宿主默认品牌；预览按宿主的字号与字重近似呈现，实际字形由宿主绘制。")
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
