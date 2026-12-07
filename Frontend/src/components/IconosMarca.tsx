import type { SVGProps } from 'react';

// Íconos de marca propios y livianos (lucide-react ya no incluye logotipos de marcas).
// Trazo con currentColor para heredar el color del texto, como los demás íconos.

type PropsIcono = SVGProps<SVGSVGElement>;

function BaseTrazo({ children, ...props }: PropsIcono) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable={false}
      {...props}
    >
      {children}
    </svg>
  );
}

export function IconoInstagram(props: PropsIcono) {
  return (
    <BaseTrazo {...props}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </BaseTrazo>
  );
}

export function IconoFacebook(props: PropsIcono) {
  return (
    <BaseTrazo {...props}>
      <path d="M15 3h-2a4 4 0 0 0-4 4v3H7v4h2v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h2z" />
    </BaseTrazo>
  );
}

export function IconoTiktok(props: PropsIcono) {
  return (
    <BaseTrazo {...props}>
      <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5" />
      <path d="M14 3c.4 2.6 2.2 4.4 5 4.6" />
    </BaseTrazo>
  );
}

export function IconoYoutube(props: PropsIcono) {
  return (
    <BaseTrazo {...props}>
      <rect x="2.5" y="5" width="19" height="14" rx="4" />
      <path d="m10 9.5 5 2.5-5 2.5z" fill="currentColor" />
    </BaseTrazo>
  );
}
