// Restore structure lost in the archived HTML. Keep original links, heading IDs and amounts.
function trip(heading, days, fares, category = '', stops = '', note = '', includes = '') {
  const prices = [...fares.matchAll(/<p>([^<]+)(?: <strong>|<\/p>\s*<p>)(₹[\d,]+)/g)]
    .map(([, car, amount]) => `<div><dt>${car}</dt><dd>${amount}</dd></div>`).join('');
  return `<article class="trip">
    <div class="trip-top"><div>${category ? `<span class="trip-type">${category}</span>` : ''}${heading}</div>
    <span class="duration">${days}</span></div>
    ${stops ? `<div class="stops">${stops.split(' → ').map(stop => `<span>${stop}</span>`).join(' ')}</div>` : ''}
    <dl class="prices">${prices}</dl>
    ${note}${includes ? `<details><summary>What’s included and what costs extra</summary><p>${includes}</p></details>` : ''}
  </article>`;
}

function packages(html) {
  return html.replace(/<p>([^<]+)<\/p>\s*(<h3[^>]*>[^<]+<\/h3>)\s*<p>([^<]+) · ([\d–-]+ days)<\/p>\s*((?:<p>[^<]+<\/p>\s*<p>₹[\d,]+<\/p>\s*)+)((?:<p>Regular[^<]*<\/p>\s*)?)<p>(Includes cab[^<]+)<\/p>/g,
    (_, category, heading, stops, days, fares, note, includes) => trip(heading, days, fares, category, stops, note, includes))
    // The archived price summary repeats the same fares twice. Keep one comparison list.
    .replace(/<p>Mussoorie - Rishikesh - Haridwar Tour: [^<]+?Published taxi package fares/, '<p>Published taxi package fares')
    .replace(/<p>([^<]+?)([\d–]+ days) · (Sedan ₹[^<]+)<\/p>/g, '<div class="trip-row"><strong>$1</strong> <span>$2 · $3</span></div>');
}

function rates(html) {
  return html.replace(/(<h3[^>]*>[^<]+<\/h3>)\s*<p>([\d–-]+ days)<\/p>\s*((?:<p>[^<]+ <strong>₹[\d,]+<\/strong><\/p>\s*)+)((?:<p>Regular\/high-season[^<]+<\/p>)?)/g,
    (_, heading, days, fares, note) => trip(heading, days, fares, '', '', note))
    .replace(/<p>(Off Season|Regular Yatra|May–June Peak|Special Demand)<\/p>\s*<p>([^<]+)<\/p>\s*<p>([^<]+)<\/p>/g,
      '<div class="season-box"><strong>$1</strong><b>$2</b><p>$3</p></div>')
    .replace(/(?:<div class="season-box">.*?<\/div>\s*)+/g, '<div class="season-list">$&</div>')
    .replace(/<a href="(\/taxi-rates\?[^"]+)">([^<]+)<br>Same fare vice versa · Approx\. ([^<]+)<br>Check this route<\/a>/g,
      (_, href, route, time) => `<a class="fare-link" href="${href}"><strong>${route.replace('↔',' ↔ ')}</strong><span>Approx. ${time} · Same fare either way</span><b>Check this route ↗</b></a>`);
}

function fareTables(html) {
  return html.replace(/<table>(\s*<thead>\s*<tr>\s*<th>(Route|Vehicle|Configuration)<\/th>[^]*?<\/table>)/g, (_, table, first) => {
      const headers = [...table.matchAll(/<th>([^<]+)<\/th>/g)].map(m => m[1]);
      let i = 0;
      return `<table class="fare-grid ${first === 'Route' ? 'fixed' : 'daily'}">` +
        table.replace(/<td>/g, () => `<td data-label="${headers[i++ % headers.length]}">`);
    });
}

function fleet(html) {
  return html.replace(/<p>(\d+)Passengers<\/p>/g, '<p>$1 passengers</p>')
    .replace(/<p>([^<]*\|[^<]*)<\/p>/g, (_, text) => '<p>'+text.replaceAll('|',' · ')+'</p>')
    .replace(/<p>(Seating|Luggage|AC|Models|Force Urbania \d+ Seater)<\/p>\s*<p>([^<]+)<\/p>/g, '<p>$1$2</p>')
    .replace(/<p>(Vehicle Types|Smallest|Largest|Recommended for Char Dham|Seating|Luggage|AC|Models|Best For|Pricing|Force Urbania \d+ Seater|May–June Peak|[^<₹]{1,38}(?=₹))([^<]+)<\/p>/g,
      '<div class="spec"><dt>$1</dt><dd>$2</dd></div>')
    .replace(/(?:<div class="spec">.*?<\/div>\s*)+/g, '<dl class="specs">$&</dl>')
    .replace(/<a class="route-choice" href="(\/fleet\/[^"]+)">(<img [^>]+>)<br>([^<]+)<br>(<strong>[^<]+<\/strong>)\s*<br>([^<]+)<br>(\d+)\|([^<]+)<br>([^<]+)<\/a>/g,
      (_, href, image, type, name, description, seats, bags, price) => {
        const luggage = {'Dedicated Rear':'Rear luggage space','Confirm luggage':'Confirm luggage space'}[bags] || bags.toLowerCase()+' bags';
        return `<a class="car-link" href="${href}">${image}<span class="car-info">
          ${type === 'Sedan' ? '' : `<span class="trip-type">${type}</span>`}${name}
          <span>${description}</span><span class="car-cap"><b>${seats} seats</b> <b>${luggage}</b></span>
          <span class="car-price">${price.replace('/day regular/high',' per day · Regular / high season')}</span>
          <b class="car-more">View vehicle →</b></span></a>`;
      });
}

export function present(route, html) {
  return html.replace(/<body\b[^>]*>[\s\S]*?<\/body>/, body => {
    // Decode only line breaks. Other escaped markup must stay text.
    body = body.replace(/(?:&lt;br\s*\/?&gt;)+/gi, '<br>');
    if (route === '/taxi-rates') return fareTables(rates(body));
    if (route === '/tour-packages') return packages(body);
    if (route === '/fleet' || route.startsWith('/fleet/')) body = fareTables(fleet(body));
    if (route === '/one-way-taxi') body = body.replace(/<p>(Step \d+)<\/p>\s*(<h3[^>]*>[^<]+<\/h3>)\s*(<p>[^<]+<\/p>)/g,
      '<div class="booking-step"><b>$1</b>$2$3</div>');
    return body.replace(/<p>((?:<a class="route-choice"[^>]+>.*?<\/a>\s*)+)<\/p>/g, '<div class="choice-list">$1</div>');
  });
}
