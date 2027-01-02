import { useEffect, useMemo, useState } from 'react';
import {
  annotateToRubySegments,
  getLoadedZhuyinDictSync,
  loadZhuyinDict,
  type ZhuyinDict,
} from '../utils/zhuyinRuby';

interface RubyTextProps {
  text: string;
  enabled: boolean;
  className?: string;
}

const RARE_GLYPH_MAP: Record<string, { className: string; title: string }> = {
  '𪹚': {
    className: 'rare-glyph-bong',
    title: '𪹚（火旁，客語 bong，苗栗元宵炸龍）',
  },
};

const RARE_GLYPH_SPLIT_RE = /(𪹚)/g;

export function RareGlyphText({ text }: { text: string }) {
  if (!text || !RARE_GLYPH_SPLIT_RE.test(text)) {
    return <>{text}</>;
  }
  RARE_GLYPH_SPLIT_RE.lastIndex = 0;
  const parts = text.split(RARE_GLYPH_SPLIT_RE);
  return (
    <>
      {parts.map((part, idx) => {
        const meta = RARE_GLYPH_MAP[part];
        if (!meta) return part;
        return (
          <span key={idx} className={meta.className} title={meta.title}>
            <span className="rare-glyph-char">{part}</span>
          </span>
        );
      })}
    </>
  );
}

export function RubyText({ text, enabled, className }: RubyTextProps) {
  const [dict, setDict] = useState<ZhuyinDict | null>(() =>
    enabled ? getLoadedZhuyinDictSync() : null,
  );

  useEffect(() => {
    if (!enabled) return;
    const existing = getLoadedZhuyinDictSync();
    if (existing) {
      setDict(existing);
      return;
    }
    let cancelled = false;
    void loadZhuyinDict().then((loaded) => {
      if (!cancelled) setDict(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  const segments = useMemo(() => {
    if (!enabled || !dict || !text) return null;
    return annotateToRubySegments(text, dict);
  }, [enabled, dict, text]);

  if (!enabled || !segments) {
    return <RareGlyphText text={text} />;
  }

  return (
    <span className={`zhuyin-ruby-wrap ${className ?? ''}`}>
      {segments.map((seg, idx) =>
        seg.zhuyin ? (
          <ruby key={idx} className="zhuyin-ruby zy-word">
            <span className="zy-char">
              <RareGlyphText text={seg.text} />
            </span>
            <rt className="zy-bopomofo" aria-hidden="true">
              {seg.zhuyin}
            </rt>
          </ruby>
        ) : (
          seg.text
            .split(/([，。、：；！？「」『』（）《》〈〉【】]+)/)
            .map((part, pIdx) =>
              part ? (
                pIdx % 2 === 1 ? (
                  <span key={`${idx}-${pIdx}`} className="zhuyin-punct">
                    {part}
                  </span>
                ) : (
                  <span key={`${idx}-${pIdx}`}>
                    <RareGlyphText text={part} />
                  </span>
                )
              ) : null,
            )
        ),
      )}
    </span>
  );
}
