import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLang, pick } from '../../context/LanguageContext';
import { catalogs } from '../../data/catalogs';
import './bookShelf.css';

const BOOK_W = 250;
const BOOK_H = 330;
const BOOK_T = 36;
const GAP = 12;
const STEP = BOOK_T + GAP; // 相邻书脊间距 48px
const BASE_ANGLE = 50;
const Z_POP = 55;
const Z_HOVER = 80; // 悬停时飞到正中的那本，压在其它书之上
const STAGE_H = 470;
const HOVER_DELAY = 170; // 指针在书上停留多久才切换焦点（ms）
const HOVER_JITTER = 6; // 小于该位移视为手抖，不重新判定悬停
// 按书本数量计算全部排开所需的最小舞台宽度（最末一本在选中首册时偏移最大）
const STAGE_NEED_W = (() => {
  const maxDist = Math.max(1, catalogs.length - 1);
  const angle = ((BASE_ANGLE + (maxDist - 1) * 4) * Math.PI) / 180;
  const spineX = BOOK_W / 2 + GAP + (maxDist - 1) * STEP;
  const cx = spineX + (BOOK_W / 2) * Math.cos(angle);
  const half = cx + (BOOK_W / 2) * Math.cos(angle) + (BOOK_T / 2) * Math.sin(angle);
  return Math.ceil(half * 2 + 60);
})();

/* 把 #rrggbb 按比例压暗，用于书脊 / 封底 */
function shade(hex, pct) {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = Math.round(((n >> 16) & 255) * pct);
  const g = Math.round(((n >> 8) & 255) * pct);
  const b = Math.round((n & 255) * pct);
  return `rgb(${r}, ${g}, ${b})`;
}

/* 极简白色线稿插画（每个分类一种） */
function CoverArt({ id }) {
  const s = {
    fill: 'none',
    stroke: 'rgba(255,255,255,0.88)',
    strokeWidth: 1.4,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  };
  let art;
  switch (id) {
    case 'knee-joints':
      art = (
        <>
          <circle cx="60" cy="64" r="9" {...s} />
          <path d="M60 55 V38" {...s} />
          <path d="M52 38 H68" {...s} />
          <circle cx="52" cy="30" r="2.6" {...s} />
          <circle cx="68" cy="30" r="2.6" {...s} />
          <path d="M60 73 V88" {...s} />
          <path d="M50 96 L60 88 L70 96" {...s} />
          <circle cx="47" cy="99" r="2.6" {...s} />
          <circle cx="73" cy="99" r="2.6" {...s} />
          <path d="M28 64 H46" {...s} />
          <path d="M74 64 H92" {...s} />
        </>
      );
      break;
    case 'adapters':
      art = (
        <>
          <path d="M45 66 L60 94 L75 66 Z" {...s} />
          <path d="M60 94 V116" {...s} />
          <path d="M52 116 H68" {...s} />
          <path d="M42 66 H78" {...s} />
          <circle cx="60" cy="50" r="4.5" {...s} />
          <path d="M60 45 V34" {...s} />
          <path d="M48 34 H72" {...s} />
          <path d="M36 50 H48" {...s} />
          <path d="M72 50 H84" {...s} />
        </>
      );
      break;
    case 'prosthetic-feet':
      art = (
        <>
          <path d="M36 116 C38 94 52 86 64 86 C73 86 81 90 84 98 C87 105 84 112 82 116 Z" {...s} />
          <path d="M64 86 V60" {...s} />
          <path d="M54 60 H74" {...s} />
          <path d="M54 48 H74" {...s} />
          <path d="M46 116 C46 124 58 126 64 126 C70 126 82 124 82 116" {...s} />
        </>
      );
      break;
    case 'machines':
      art = (
        <>
          <rect x="34" y="44" width="52" height="52" rx="5" {...s} />
          <circle cx="60" cy="70" r="14" {...s} />
          <circle cx="60" cy="70" r="3.4" {...s} />
          <path d="M34 60 H22" {...s} />
          <path d="M86 60 H98" {...s} />
          <path d="M60 30 V44" {...s} />
          <path d="M22 96 H98" {...s} />
        </>
      );
      break;
    case 'orthotics':
      art = (
        <>
          <path d="M58 28 V112" {...s} />
          <path d="M58 28 H44" {...s} />
          <path d="M58 28 H72" {...s} />
          <path d="M44 40 V72" {...s} />
          <path d="M72 40 V72" {...s} />
          <path d="M58 72 H88" {...s} />
          <path d="M44 112 C44 124 72 124 72 112" {...s} />
        </>
      );
      break;
    case 'raw-materials':
      art = (
        <>
          <rect x="42" y="30" width="36" height="86" rx="5" {...s} />
          <path d="M42 46 H28" {...s} />
          <path d="M78 46 H92" {...s} />
          <ellipse cx="60" cy="30" rx="18" ry="6" {...s} />
          <ellipse cx="60" cy="116" rx="18" ry="6" {...s} />
          <path d="M52 30 V116" {...s} />
          <path d="M68 30 V116" {...s} />
        </>
      );
      break;
    default:
      art = (
        <>
          <circle cx="60" cy="70" r="8" {...s} />
          <circle cx="42" cy="52" r="3.4" {...s} />
          <circle cx="78" cy="52" r="3.4" {...s} />
          <circle cx="42" cy="88" r="3.4" {...s} />
          <circle cx="78" cy="88" r="3.4" {...s} />
          <path d="M50 60 L66 74" {...s} />
          <path d="M70 60 L54 74" {...s} />
          <path d="M48 52 L56 63" {...s} />
          <path d="M72 52 L64 63" {...s} />
        </>
      );
  }
  return (
    <svg viewBox="0 0 120 140" aria-hidden="true">
      {art}
    </svg>
  );
}

/* 单本 3D 书：封面 / 封底 / 书脊 / 纸页切口 */
function Book3D({ catalog, index, flipped, parallax, onClick, dim = false }) {
  const num = String(index + 1).padStart(2, '0');
  const style = {
    '--w': `${BOOK_W}px`,
    '--h': `${BOOK_H}px`,
    '--t': `${BOOK_T}px`,
    '--c': dim ? shade(catalog.color, 0.58) : catalog.color,
    '--c-dark': dim ? shade(catalog.color, 0.4) : shade(catalog.color, 0.68),
  };
  if (parallax) {
    style.transform = `rotateX(${parallax.rx}deg) rotateY(${parallax.ry}deg)`;
  }

  const spine = (
    <>
      <div className="spine-title">{catalog.titleEn}</div>
      <div className="spine-index">{num}</div>
    </>
  );
  const pages = <div className="pages-texture" />;

  return (
    <button
      type="button"
      className={`book3d${flipped ? ' flipped' : ''}`}
      style={style}
      onClick={onClick}
      aria-label={`${catalog.titleEn} — ${catalog.titleZh}`}
    >
      <div className="face cover">
        <div className="cover-inner">
          <span className="cover-brand">AOSUO</span>
          <span className={`cover-art${catalog.coverImage ? ' has-photo' : ''}`}>
            {catalog.coverImage ? (
              <img className="cover-img" src={catalog.coverImage} alt="" loading="lazy" decoding="async" />
            ) : (
              <CoverArt id={catalog.id} />
            )}
          </span>
          <span className="cover-meta">
            <span className="cover-num">{num}</span>
            <span className="cover-title">{catalog.titleEn}</span>
          </span>
        </div>
      </div>
      <div className="face back" />
      <div className="face edge-left">{flipped ? pages : spine}</div>
      <div className="face edge-right">{flipped ? spine : pages}</div>
    </button>
  );
}

export default function BookShelf() {
  const { lang } = useLang();
  const total = catalogs.length;
  const [selected, setSelected] = useState(0);
  const [hovered, setHovered] = useState(null);
  const [open, setOpen] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [scale, setScale] = useState(1);
  const stageRef = useRef(null);
  const dragRef = useRef(null);
  const suppressRef = useRef(false);
  const hoveredRef = useRef(null);
  const pendingRef = useRef(undefined); // undefined=无待定；number=等待生效的悬停目标
  const hoverTimerRef = useRef(0);
  const hoverAnchorRef = useRef(null);

  /* 舞台宽度不足时整体等比缩小，保证 7 本书都能看到、不横向溢出 */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => setScale(Math.min(1, el.clientWidth / STAGE_NEED_W));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const stopHoverTimer = useCallback(() => {
    window.clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = 0;
    pendingRef.current = undefined;
  }, []);

  /* 悬停意图：指针在某本书上停住片刻才切换焦点，快速扫过时书架不跟着来回追 */
  const scheduleHover = useCallback((idx) => {
    if (pendingRef.current === idx) return;
    if (pendingRef.current === undefined && hoveredRef.current === idx) return;
    window.clearTimeout(hoverTimerRef.current);
    pendingRef.current = idx;
    hoverTimerRef.current = window.setTimeout(() => {
      hoverTimerRef.current = 0;
      pendingRef.current = undefined;
      if (hoveredRef.current === idx) return;
      hoveredRef.current = idx;
      setHovered(idx);
    }, HOVER_DELAY);
  }, []);

  useEffect(() => () => window.clearTimeout(hoverTimerRef.current), []);

  const goTo = useCallback((n) => {
    stopHoverTimer();
    hoveredRef.current = null;
    setHovered(null);
    setSelected(((n % total) + total) % total);
  }, [stopHoverTimer, total]);
  const next = useCallback(() => goTo(selected + 1), [goTo, selected]);
  const prev = useCallback(() => goTo(selected - 1), [goTo, selected]);

  useEffect(() => {
    const onKey = (e) => {
      if (open) {
        if (e.key === 'Escape') setOpen(false);
        return;
      }
      if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, next, prev]);

  /* 详情沉浸页打开时锁定页面滚动 */
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  /* 命中表：在「静止布局」下逐点采样，指针落在哪本书看得见的位置就命中哪本。
     悬停只会让一本书飞到正中，其余书不动，所以这张表在 selected 变化前一直有效，
     不会出现「书飞走后指针落到另一本书上」的连锁切换。 */
  const hitMapRef = useRef(null);
  const hitMapTimerRef = useRef(0);

  const buildHitMap = useCallback(() => {
    const el = stageRef.current;
    if (!el) return false;
    if (hoveredRef.current != null) return false; // 等回到静止布局再采样
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    const s = scale || 1;
    const yMin = r.top + 96 * s;
    const yMax = yMin + BOOK_H * s;
    const midY = (yMin + yMax) / 2;
    const step = 4;
    const xs = [];
    for (let x = Math.floor(r.left); x <= r.right; x += step) {
      const e = document.elementFromPoint(x, midY);
      const slot = e instanceof Element ? e.closest('[data-book]') : null;
      xs.push(slot ? Number(slot.dataset.book) : -1);
    }
    hitMapRef.current = { x0: Math.floor(r.left), step, xs, yMin, yMax };
    return true;
  }, [scale]);

  useEffect(() => {
    hitMapRef.current = null;
    window.clearTimeout(hitMapTimerRef.current);
    let tries = 0;
    const tryBuild = () => {
      if (buildHitMap()) return;
      if (tries < 6) {
        tries += 1;
        hitMapTimerRef.current = window.setTimeout(tryBuild, 260);
      }
    };
    // 等排布过渡（1.05s）结束再采样
    hitMapTimerRef.current = window.setTimeout(tryBuild, 1150);
    return () => window.clearTimeout(hitMapTimerRef.current);
  }, [selected, scale, buildHitMap]);

  const hitTestBook = (clientX, clientY) => {
    const m = hitMapRef.current;
    if (!m) return -1;
    if (clientY < m.yMin || clientY > m.yMax) return -1;
    const i = Math.round((clientX - m.x0) / m.step);
    if (i < 0 || i >= m.xs.length) return -1;
    return m.xs[i];
  };

  const onLeave = () => {
    stopHoverTimer();
    hoverAnchorRef.current = null;
    hoveredRef.current = null;
    setHovered(null);
    setTilt({ rx: 0, ry: 0 });
  };

  const onPointerDown = (e) => {
    if (open) return;
    dragRef.current = { startX: e.clientX, startY: e.clientY, moved: false };
  };

  const onPointerMove = (e) => {
    const d = dragRef.current;
    if (d && !d.moved) {
      if (Math.abs(e.clientX - d.startX) > 12 || Math.abs(e.clientY - d.startY) > 12) {
        d.moved = true;
      }
    }
    const el = stageRef.current;
    if (!el || open || d?.moved) return;

    // 视差微倾跟随指针
    const r = el.getBoundingClientRect();
    const px = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    const py = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    setTilt({
      rx: -Math.max(-1, Math.min(1, py)) * 6,
      ry: Math.max(-1, Math.min(1, px)) * 6,
    });

    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    // 手抖忽略：位移过小就不重新判定，避免连锁切换
    const a = hoverAnchorRef.current;
    if (a && Math.abs(e.clientX - a.x) < HOVER_JITTER && Math.abs(e.clientY - a.y) < HOVER_JITTER) {
      return;
    }
    hoverAnchorRef.current = { x: e.clientX, y: e.clientY };
    // 按「静止布局」的几何位置判定悬停目标（不依赖 DOM 命中），
    // 这样被悬停的书飞走后指针不会落到另一本书上，不会引起连锁切换
    const idx = hitTestBook(e.clientX, e.clientY);
    if (idx < 0) return;
    scheduleHover(idx);
  };

  const onPointerUp = (e) => {
    const d = dragRef.current;
    if (!d || open) return;
    dragRef.current = null;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (d.moved && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
      suppressRef.current = true;
      setTimeout(() => {
        suppressRef.current = false;
      }, 80);
      if (dx < 0) next();
      else prev();
    }
  };

  const onBookClick = (i) => {
    if (suppressRef.current) return;
    // 悬停飞出中的那本：第一次点击先把它设为选中，再点一次才打开抽屉
    const isFlying = hovered != null && hovered === i && i !== selected;
    if (i === selected && !isFlying) {
      stopHoverTimer();
      hoveredRef.current = null;
      setHovered(null);
      setOpen(true);
    } else goTo(i);
  };

  const active = catalogs[selected];

  return (
    <section className="shelf-section" data-component="book-shelf">
      <div className="shelf-head">
        <p className="shelf-eyebrow">AOSUO COLLECTION</p>
        <h2 className="shelf-title">PRODUCT CATALOG</h2>
      </div>

      <div className="shelf-stage-wrap" style={{ height: `${Math.round(STAGE_H * scale)}px` }}>
      <div
        ref={stageRef}
        className="shelf-stage"
        style={{
          transform: scale < 1 ? `scale(${scale})` : undefined,
          transformOrigin: 'center top',
        }}
        onPointerLeave={onLeave}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        <div className="shelf-3d">
          {catalogs.map((catalog, i) => {
            // 其余书永远按「选中的那本」排布，不跟着悬停换位
            const offset = i - selected;
            const dist = Math.abs(offset);
            const isHovered = hovered != null && hovered === i;
            // 飞到正中的那本一律正面朝外
            const flip = isHovered ? false : offset < 0;
            const dim = hovered != null && !isHovered;
            const angle = offset === 0 ? 0 : BASE_ANGLE + (dist - 1) * 4;
            const theta = isHovered ? 0 : (offset === 0 ? 0 : Math.sign(offset) * angle);
            const spineX =
              offset === 0
                ? -BOOK_W / 2
                : Math.sign(offset) * (BOOK_W / 2 + GAP + (dist - 1) * STEP);
            // 统一以「书块中心」为变换原点，避免居中 / 侧立两种轴心之间瞬跳
            const centerShift = (BOOK_W / 2) * Math.cos((Math.abs(theta) * Math.PI) / 180);
            const centerX = offset === 0 ? 0 : (flip ? spineX - centerShift : spineX + centerShift);
            // 悬停的那本单独飞到正中并抬高到最上层，其余书原地不动只变暗；
            // 不再整排换位，避免所有书同时穿过中心互相穿插
            const tx = isHovered ? 0 : centerX;
            const z = isHovered ? Z_HOVER : (offset === 0 ? Z_POP : 0);
            const zoom = isHovered ? 1.08 : 1;
            const slotTransform = `translate3d(${tx}px, 0px, ${z}px) rotateY(${theta}deg) scale(${zoom})`;

            return (
              <div
                key={catalog.id}
                className="book-slot"
                data-book={i}
                style={{
                  '--w': `${BOOK_W}px`,
                  '--h': `${BOOK_H}px`,
                  transform: slotTransform,
                  transformOrigin: '50% 50%',
                }}
              >
                <Book3D
                  catalog={catalog}
                  index={i}
                  flipped={flip}
                  dim={dim}
                  parallax={isHovered || (offset === 0 && hovered == null) ? tilt : null}
                  onClick={() => onBookClick(i)}
                />
              </div>
            );
          })}
        </div>

        <div className="shelf-floor" aria-hidden="true">
          {catalogs.map((catalog, i) => {
            const offset = i - selected;
            const dist = Math.abs(offset);
            const flip = offset < 0;
            const angle = offset === 0 ? 0 : BASE_ANGLE + (dist - 1) * 4;
            const spineX =
              offset === 0
                ? -BOOK_W / 2
                : Math.sign(offset) * (BOOK_W / 2 + GAP + (dist - 1) * STEP);
            const centerShift = (BOOK_W / 2) * Math.cos((angle * Math.PI) / 180);
            const centerX = offset === 0 ? 0 : (flip ? spineX - centerShift : spineX + centerShift);
            return (
              <div
                key={catalog.id}
                className={`book-shadow${offset === 0 ? ' is-selected' : ''}`}
                style={{ left: `calc(50% + ${centerX}px)` }}
              />
            );
          })}
        </div>
      </div>
      </div>

      <div className="shelf-desk" aria-hidden="true" />

      <div className="shelf-controls">
        <button type="button" className="shelf-arrow" onClick={prev} aria-label="Previous">
          &#8249;
        </button>

        <div className="shelf-pager">
          {catalogs.map((catalog, i) => (
            <button
              key={catalog.id}
              type="button"
              className={`pager-item${i === selected ? ' active' : ''}`}
              onClick={() => goTo(i)}
            >
              {String(i + 1).padStart(2, '0')}
            </button>
          ))}
        </div>

        <button type="button" className="shelf-arrow" onClick={next} aria-label="Next">
          &#8250;
        </button>
      </div>

      <p className="shelf-hint">Explore Specifications</p>

      {open && active && (
        <div
          className="shelf-drawer"
          style={{ background: active.themeBg }}
          role="dialog"
          aria-modal="true"
        >
          <div className="drawer-top">
            <button type="button" className="drawer-back" onClick={() => setOpen(false)}>
              <span aria-hidden="true">&#8592;</span> Back to Shelf
            </button>
          </div>

          <div className="drawer-body">
            <div className="drawer-book">
              <Book3D catalog={active} index={selected} flipped={false} parallax={null} />
            </div>

            <div className="drawer-info">
              <p className="drawer-num">
                {String(selected + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
              </p>
              <h3 className="drawer-title-zh">{active.titleZh}</h3>
              <p className="drawer-title-en">{active.titleEn}</p>
              <p className="drawer-summary">{pick(active.summary, lang)}</p>

              <p className="drawer-specs-label">
                {pick({ zh: '代表型号', en: 'Representative Models' }, lang)}
              </p>
              <ul className="drawer-specs">
                {active.specs.map((spec, idx) => (
                  <li key={idx}>{pick(spec, lang)}</li>
                ))}
              </ul>

              <div className="drawer-actions">
                {active.pdfUrl && active.pdfUrl !== '#' ? (
                  <a
                    className="drawer-pdf"
                    href={active.pdfUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {pick({ zh: '下载 PDF 目录 ↗', en: 'Download PDF Catalogue ↗' }, lang)}
                  </a>
                ) : (
                  <span className="drawer-pdf is-pending">
                    {pick({ zh: 'PDF 目录整理中', en: 'PDF catalogue coming soon' }, lang)}
                  </span>
                )}
                <Link className="drawer-quote" to="/contact">
                  Request Quote <span aria-hidden="true">&#8599;</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
