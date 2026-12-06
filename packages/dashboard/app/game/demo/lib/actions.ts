export function mapsUrl(name: string, lines: string[]): string {
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([name, ...lines].join(', '));
}

export function download(filename: string, text: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildVcard(name: string, lines: string[]): string {
  return ['BEGIN:VCARD', 'VERSION:3.0', `FN:${name}`, `ORG:${name}`, `ADR;TYPE=WORK:;;${lines.join(', ')};;;;`, 'END:VCARD'].join('\r\n');
}

function nextSunday(from = new Date()): Date {
  const d = new Date(from);
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7));
  return d;
}

export function buildIcs(title: string, times: string[], rrule: string, tz: string): string {
  const day = nextSunday();
  const ymd = `${day.getFullYear()}${String(day.getMonth() + 1).padStart(2, '0')}${String(day.getDate()).padStart(2, '0')}`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const events = times.map((t, i) => {
    const [h, m] = t.split(':').map(Number) as [number, number];
    const end = `${String(h + 1).padStart(2, '0')}${String(m).padStart(2, '0')}00`;
    const start = `${String(h).padStart(2, '0')}${String(m).padStart(2, '0')}00`;
    return ['BEGIN:VEVENT', `UID:arenza-demo-${i}-${ymd}@arenza.tv`, `DTSTAMP:${stamp}`,
      `DTSTART;TZID=${tz}:${ymd}T${start}`, `DTEND;TZID=${tz}:${ymd}T${end}`,
      `RRULE:${rrule}`, `SUMMARY:${title}`, 'END:VEVENT'].join('\r\n');
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Arenza//Demo//EN', ...events, 'END:VCALENDAR'].join('\r\n');
}
