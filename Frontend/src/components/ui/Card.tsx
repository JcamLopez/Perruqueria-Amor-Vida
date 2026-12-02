import type { HTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export function Card({ className, ...resto }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('rounded-tarjeta border border-borde bg-superficie shadow-suave', className)}
      {...resto}
    />
  );
}
