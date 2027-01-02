import { ButtonLink } from '../../shared/ui/button.tsx';
import { Message } from '../../shared/ui/message.tsx';

type AdminMissingProps = {
  readonly title: string;
  readonly to: string;
  readonly label: string;
};

export function AdminMissing({ title, to, label }: AdminMissingProps) {
  return (
    <Message title={title} text="Link có thể đã cũ hoặc bị gõ sai.">
      <ButtonLink to={to}>{label}</ButtonLink>
    </Message>
  );
}

/** An id from the address, or undefined when it cannot be one. */
export function readPathId(text: string | undefined): number | undefined {
  const id = Number(text);
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}
