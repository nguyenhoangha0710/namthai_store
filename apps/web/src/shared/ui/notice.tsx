import type { ReactNode } from 'react';

type NoticeProps = {
  readonly title: string;
  readonly tone?: 'good' | 'plain' | 'bad';
  readonly children?: ReactNode;
};

/** The outcome of something the person just did. Screen readers hear it right away. */
export function Notice({ title, tone = 'plain', children }: NoticeProps) {
  return (
    <div className={`notice notice-${tone}`} role={tone === 'bad' ? 'alert' : 'status'}>
      <strong>{title}</strong>
      {children && <p>{children}</p>}
    </div>
  );
}
