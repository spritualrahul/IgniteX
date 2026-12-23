'use client';

import { useState, useEffect } from 'react';

interface BlogShareAndProgressProps {
  title: string;
  slug: string;
  description: string;
}

export function BlogShareAndProgress({ title }: BlogShareAndProgressProps) {
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState('');

  useEffect(() => {
    setShareUrl(window.location.href);
  }, []);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy text: ', err);
    }
  };

  const shareLinks = {
    whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${title} - ${shareUrl}`)}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(shareUrl)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
  };

  // SVGs for branding icons

  return (
    <div className="actions mt-10">
      <button className="line" onClick={copyToClipboard}>
        {copied ? 'Link copied' : 'Copy link'}
      </button>
      <a href={shareLinks.whatsapp}>WhatsApp ↗</a>
      <a href={shareLinks.linkedin}>LinkedIn ↗</a>
      <a href={shareLinks.twitter}>X ↗</a>
    </div>
  );
}
