import type { ReactNode } from 'react';
import { ApiError } from '../api/errors.ts';
import { Button } from './button.tsx';

type MessageProps = {
  readonly title: string;
  readonly text?: string;
  /** Use the page heading when the message is all there is. */
  readonly page?: boolean;
  readonly children?: ReactNode;
};

/** Says why a list or a page is empty and what to do next. */
export function Message({ title, text, page, children }: MessageProps) {
  const Heading = page ? 'h1' : 'h2';
  return (
    <div className={page ? 'message container' : 'message'}>
      <Heading>{title}</Heading>
      {text && <p>{text}</p>}
      {children && <div className="actions">{children}</div>}
    </div>
  );
}

export function Loading() {
  return (
    <p className="loading container" role="status">
      Đang tải…
    </p>
  );
}

type LoadErrorProps = { readonly error: unknown; readonly onRetry: () => void };

export function LoadError({ error, onRetry }: LoadErrorProps) {
  return (
    <Message title="Chưa tải được" text={adviceFor(error)}>
      <Button look="line" onClick={onRetry}>
        Thử lại
      </Button>
    </Message>
  );
}

function adviceFor(error: unknown): string {
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 429) return 'Bạn thao tác hơi nhanh. Chờ một chút rồi thử lại.';
  // The server answered, so the network of the visitor is not the problem.
  if (status >= 500) return 'Hệ thống của shop đang gặp sự cố. Chờ một chút rồi thử lại.';
  return 'Kiểm tra mạng rồi thử lại.';
}
