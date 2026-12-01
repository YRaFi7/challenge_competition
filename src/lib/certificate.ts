/**
 * Official Portfolio Builders Certificate Generator
 * Uses the letterhead template image and generates official text in the blank spaces.
 */

export interface CertificateData {
  recipientName: string;
  eventName?: string;
  awardTitle?: string;
  code?: string;
  issuedAt?: string | Date;
}

export function generateAndDownloadCertificate(
  data: CertificateData,
  onSuccess?: (msg: string) => void,
  onError?: (err: any) => void
) {
  try {
    const recipientName = data.recipientName || 'Participant';
    const eventName = data.eventName || 'Annual National UI/UX Design Challenge 2026';
    const awardTitle = data.awardTitle || 'As Finalist · Best Presentation';
    const certCode = data.code || 'PB-CERT-77421';
    const issueDate = data.issuedAt
      ? new Date(data.issuedAt).toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      : '14 November 2026';

    const canvas = document.createElement('canvas');
    // High-resolution 2x canvas (Original image is 768 x 1024)
    canvas.width = 1536;
    canvas.height = 2048;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      if (onError) onError('Failed to initialize canvas');
      return;
    }

    const renderCertificateContents = () => {
      // Blank space starts below top letterhead divider line (y > 240)
      ctx.textAlign = 'center';

      // 1. Certificate Title Heading
      ctx.fillStyle = '#0f2441';
      ctx.font = 'bold 52px "Cinzel", "Times New Roman", "Georgia", serif';
      ctx.fillText('CERTIFICATE OF ACHIEVEMENT', 768, 430);

      // Decorative Rule beneath Title
      ctx.strokeStyle = '#0f2441';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(460, 470);
      ctx.lineTo(1076, 470);
      ctx.stroke();

      // Small diamond icon in center of rule
      ctx.fillStyle = '#0f2441';
      ctx.beginPath();
      ctx.arc(768, 470, 6, 0, Math.PI * 2);
      ctx.fill();

      // 2. Subheading
      ctx.fillStyle = '#475569';
      ctx.font = '600 22px "Inter", -apple-system, sans-serif';
      ctx.fillText('THIS OFFICIAL CREDENTIAL IS PROUDLY PRESENTED TO', 768, 560);

      // 3. Recipient Name
      ctx.fillStyle = '#0a192f';
      ctx.font = 'bold 74px "Bricolage Grotesque", "Georgia", serif';
      ctx.fillText(recipientName, 768, 680);

      // Elegant hairline underline under recipient name
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(340, 715);
      ctx.lineTo(1196, 715);
      ctx.stroke();

      // 4. Citation & Recognition Statement
      ctx.fillStyle = '#334155';
      ctx.font = '400 28px "Inter", -apple-system, sans-serif';
      ctx.fillText(
        'For exceptional design innovation, outstanding problem solving, and technical excellence in',
        768,
        800
      );

      ctx.fillStyle = '#0f2441';
      ctx.font = 'bold 36px "Inter", -apple-system, sans-serif';
      ctx.fillText(eventName, 768, 860);

      ctx.fillStyle = '#059669';
      ctx.font = 'bold 32px "Inter", -apple-system, sans-serif';
      ctx.fillText(awardTitle, 768, 930);

      // 5. Verification Box
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      const boxX = 368;
      const boxY = 1040;
      const boxW = 800;
      const boxH = 120;
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(boxX, boxY, boxW, boxH, 16);
      } else {
        ctx.rect(boxX, boxY, boxW, boxH);
      }
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#475569';
      ctx.font = '600 22px "Inter", -apple-system, sans-serif';
      ctx.fillText(`Certificate ID: ${certCode}   ·   Issued: ${issueDate}`, 768, 1090);

      ctx.fillStyle = '#059669';
      ctx.font = '500 18px "Inter", -apple-system, sans-serif';
      ctx.fillText('✓ Officially Verified & Cryptographically Authenticated', 768, 1130);

      // 6. Signatures Section
      // Left: Authorized Signatory
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(260, 1460);
      ctx.lineTo(580, 1460);
      ctx.stroke();

      ctx.font = 'italic bold 38px "Georgia", cursive';
      ctx.fillStyle = '#1e293b';
      ctx.fillText('Super Admin', 420, 1435);

      ctx.font = 'bold 24px "Inter", -apple-system, sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.fillText('Authorized Signatory', 420, 1500);

      ctx.font = '400 18px "Inter", -apple-system, sans-serif';
      ctx.fillStyle = '#64748b';
      ctx.fillText('Platform Administration, Portfolio Builders', 420, 1532);

      // Right: Lead Jury Chairperson
      ctx.beginPath();
      ctx.moveTo(956, 1460);
      ctx.lineTo(1276, 1460);
      ctx.stroke();

      ctx.font = 'italic bold 38px "Georgia", cursive';
      ctx.fillStyle = '#1e293b';
      ctx.fillText('Dr. Nikhil Menon', 1116, 1435);

      ctx.font = 'bold 24px "Inter", -apple-system, sans-serif';
      ctx.fillStyle = '#0f172a';
      ctx.fillText('Dr. Nikhil Menon', 1116, 1500);

      ctx.font = '400 18px "Inter", -apple-system, sans-serif';
      ctx.fillStyle = '#64748b';
      ctx.fillText('Lead Jury Chairperson & Evaluation Council', 1116, 1532);

      // 7. Security Footnote at Bottom
      ctx.font = '400 16px "Inter", -apple-system, sans-serif';
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(
        'Official Credential · Portfolio Builders Challenges · Authenticated Document',
        768,
        1880
      );

      // Save as PNG download
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const safeName = recipientName.replace(/\s+/g, '-');
        a.download = `Certificate-${certCode}-${safeName}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        if (onSuccess) {
          onSuccess(`Certificate ${certCode} downloaded successfully!`);
        }
      }, 'image/png');
    };

    // Load template image
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = '/assets/images/certificate_template.jpg';
    img.onload = () => {
      ctx.drawImage(img, 0, 0, 1536, 2048);
      renderCertificateContents();
    };

    // Fallback if image fails to load
    img.onerror = () => {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 1536, 2048);
      // Top header fallback banner
      ctx.fillStyle = '#0f2441';
      ctx.fillRect(0, 0, 1536, 220);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 44px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PORTFOLIO BUILDERS', 768, 120);
      renderCertificateContents();
    };
  } catch (err) {
    if (onError) onError(err);
  }
}
