'use client';

import React, { useState } from 'react';
import { Award, Check, Copy } from 'lucide-react';
import { useToast } from '@/components/Toast';
import Button from '@/components/ui/Button';

/**
 * Generates a shields.io AEO badge markdown and copies to clipboard.
 * @param {{ score: number, grade: string, auditId: string }} props
 */
export default function CopyBadgeButton({ score, grade, auditId }) {
  const [copied, setCopied] = useState(false);
  const toast = useToast();

  const getColor = (s) => {
    if (s >= 90) return '10b981';
    if (s >= 80) return '3b82f6';
    if (s >= 70) return 'f59e0b';
    return 'ef4444';
  };

  const handleCopy = async () => {
    try {
      const reportUrl = typeof window !== 'undefined' ? window.location.href : '';
      const color = getColor(score);
      const label = `AEO%20Score`;
      const value = `${score}%2F100%20(${encodeURIComponent(grade)})`;
      const badge = `[![AEO Score](https://img.shields.io/badge/${label}-${value}-${color}?style=flat-square&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNCIgaGVpZ2h0PSIyNCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IndoaXRlIiBzdHJva2Utd2lkdGg9IjIiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0ibTEyIDMtMS45IDUuOGE4IDggMCAwIDEgMS45IDEuMiA4IDggMCAwIDEgMS45LTEuMnptMCAxOC01LTcuNWMtMSAuNi0yLjIuOC0zLjUuNSAzLjUtMi4yIDQuNS01LjEgNC41LTguNSAwLTEuOSA0LjEtMS45IDQuMS0uMS4xIDMuNSAxLjEgNi40IDQuNyA4LjZ6Ii8+PC9zdmc+)](${reportUrl})`;
      await navigator.clipboard.writeText(badge);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.error('Could not access the clipboard. Check your browser permissions.');
    }
  };

  return (
    <Button
      variant="secondary"
      size="sm"
      icon={copied ? Check : Award}
      onClick={handleCopy}
    >
      {copied ? 'Copied' : 'Copy badge'}
    </Button>
  );
}
