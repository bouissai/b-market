import { BUSINESS_INFO, PHONE_LINK, SITE_URL } from './site-seo';

export type MailSection = {
	label: string;
	lines: { text: string; value?: string }[];
	total?: string;
};

type Message = {
	kicker: string;
	title: string;
	intro: string;
	code?: string;
	sections?: MailSection[];
	action?: { label: string; href: string };
	notes?: string[];
	conditions?: string;
};

function escape(value: string) {
	return value
		.replaceAll('&', '&amp;')
		.replaceAll('<', '&lt;')
		.replaceAll('>', '&gt;')
		.replaceAll('"', '&quot;')
		.replaceAll("'", '&#39;')
		.replace(/\r?\n/g, '<br>');
}

const table =
	'<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0">';
const linkStyle = 'color:#68400e;text-decoration:underline';
const small = 'font:14px/21px Arial,sans-serif;color:#59544d;';
const label =
	'font:bold 12px/18px Arial,sans-serif;color:#83521c;text-transform:uppercase;letter-spacing:1.2px;';

function section({ label: heading, lines, total }: MailSection) {
	return `<tr><td style="padding:18px 0 0">${table}
		<tr><td colspan="2" style="${label}padding-bottom:6px">${escape(heading)}</td></tr>
		${lines.map(line => `<tr><td colspan="${line.value ? 1 : 2}" style="font:15px/22px Arial,sans-serif;color:#29241e;padding:10px 0;border-top:1px solid #e7ded0;overflow-wrap:anywhere;word-break:break-word">${escape(line.text)}</td>${line.value ? `<td style="font:bold 15px/22px Arial,sans-serif;color:#29241e;padding:10px 0 10px 8px;text-align:right;white-space:nowrap;border-top:1px solid #e7ded0">${escape(line.value)}</td>` : ''}</tr>`).join('')}
		${total ? `<tr><td style="font:bold 15px/22px Arial,sans-serif;color:#29241e;background:#f7efdf;padding:12px">Total TTC estimé</td><td style="font:bold 17px/22px Arial,sans-serif;color:#29241e;background:#f7efdf;padding:12px;text-align:right;white-space:nowrap">${escape(total)}</td></tr>` : ''}
	</table></td></tr>`;
}

// Pas de ressource distante. Les contenus variables sont échappés, même les
// champs du catalogue et les messages reçus via les formulaires publics.
export function mailHtml(message: Message) {
	const {
		kicker,
		title,
		intro,
		code,
		sections = [],
		action,
		notes = [],
		conditions,
	} = message;
	return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)}</title></head>
<body style="margin:0;padding:0;background:#f4f1eb;font-family:Arial,sans-serif;color:#29241e">
	<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escape(intro)}</div>
	${table}<tr><td align="center" style="padding:20px 10px">
	<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background:#ffffff;text-align:left;border-collapse:separate">
		<tr><td style="background:#201c18;border-top:4px solid #e7af52;padding:20px 24px">
			<div style="font:bold 25px/28px Arial,sans-serif;color:#fff8ea;letter-spacing:1px"><span style="color:#f9c46c">B</span> MARKET</div>
			<div style="font:bold 10px/16px Arial,sans-serif;color:#f9c46c;letter-spacing:1.5px">BOUCHERIE BOUISSA</div>
		</td></tr>
		<tr><td style="padding:26px 24px 24px">${table}
			<tr><td style="${label}">${escape(kicker)}</td></tr>
			<tr><td style="padding:6px 0 14px"><h1 style="font:bold 26px/31px Georgia,serif;color:#201c18;margin:0">${escape(title)}</h1></td></tr>
			<tr><td style="font:16px/24px Arial,sans-serif;color:#3c352e">${escape(intro)}</td></tr>
			${code ? `<tr><td style="padding:20px 0 4px"><div style="font:bold 28px/42px monospace;letter-spacing:4px;background:#f7efdf;text-align:center;padding:12px 0;color:#201c18">${escape(code)}</div></td></tr>` : ''}
			${sections.map(section).join('')}
			${action ? `<tr><td style="padding-top:22px"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#fac66b" style="border-radius:6px;text-align:center;mso-padding-alt:14px 20px"><a href="${escape(action.href)}" style="display:inline-block;font:bold 16px/21px Arial,sans-serif;color:#201c18;text-decoration:none;padding:14px 20px">${escape(action.label)}</a></td></tr></table></td></tr>` : ''}
			${notes.map(note => `<tr><td style="${small}padding-top:14px">${escape(note)}</td></tr>`).join('')}
			${conditions ? `<tr><td style="${small}padding-top:14px"><a style="${linkStyle}" href="${SITE_URL}/cgv">${escape(conditions)}</a></td></tr>` : ''}
		</table></td></tr>
		<tr><td style="${small}border-top:1px solid #e7ded0;padding:18px 24px 22px">
			<strong>B Market · Boucherie Bouissa</strong><br>${escape(BUSINESS_INFO.address)}<br>
			<a href="${PHONE_LINK}" style="${linkStyle}">${escape(BUSINESS_INFO.phone)}</a> · <a href="mailto:${BUSINESS_INFO.email}" style="${linkStyle}">${BUSINESS_INFO.email}</a>
		</td></tr>
	</table>
	</td></tr></table>
</body></html>`;
}
