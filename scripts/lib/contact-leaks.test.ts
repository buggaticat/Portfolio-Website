import { describe, expect, it } from 'vitest';
import { findContactLeaks } from './contact-leaks.ts';

describe('findContactLeaks', () => {
  it('passes the resume as it should read', () => {
    const resume = [
      'Sean Yong',
      'Based in Singapore Graduating 2029 Available for internships [TBD: dates]',
      'github.com/buggaticat linkedin.com/in/sean-yong-00324b314',
      'National University of Singapore 2025–2029 CGPA 4.65 / 5.00',
      'AUROC 0.86 0.77 0.93 0.59 (10,000-image OpenFake subset) 503 tickers',
      'Built 2026-12-03, seasons 2024-2025',
    ].join('\n');
    expect(findContactLeaks(resume)).toEqual([]);
  });

  it('finds email addresses, including in mailto links', () => {
    expect(findContactLeaks('Email sean.yong@u.nus.edu or mailto:sean+cv@example.com')).toEqual([
      'sean.yong@u.nus.edu',
      'sean+cv@example.com',
    ]);
  });

  it('finds phone numbers in the usual Singapore and international formats', () => {
    const text = 'Phone +65 9123 4567. Mobile 91234567. Office (65) 6123-4567. tel:+6598765432';
    expect(findContactLeaks(text)).toEqual(['+65 9123 4567', '91234567', '(65) 6123-4567', '+6598765432']);
  });
});
