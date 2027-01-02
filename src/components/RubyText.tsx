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
    return <>{text}</>;
  }

  return (
    <span className={`zhuyin-ruby-wrap ${className ?? ''}`}>
      {segments.map((seg, idx) =>
        seg.zhuyin ? (
          <ruby key={idx} className="zhuyin-ruby zy-word">
            <span className="zy-char">{seg.text}</span>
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
                  <span key={`${idx}-${pIdx}`}>{part}</span>
                )
              ) : null,
            )
        ),
      )}
    </span>
  );
}
