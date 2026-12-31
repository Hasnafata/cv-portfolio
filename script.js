
'use strict';

const $ = id => document.getElementById(id);

// Membuat elemen HTML secara dinamis
function el(tag, text, cls) {
    const n = document.createElement(tag);

    if (text !== undefined) n.textContent = text;
    if (cls) n.className = cls;

    return n;
}

// Menentukan tingkat keahlian
function level(s) {
    if (s >= 85) {
        return ['Mahir', 'advanced'];
    } else if (s >= 70) {
        return ['Menengah', 'intermediate'];
    } else {
        return ['Dasar', 'basic'];
    }
}

// Menghitung durasi riwayat
function period(r, now = new Date().getFullYear()) {
    if (r.tahun_mulai == null) {
        return 'Tahun belum dicantumkan';
    }

    const end = r.tahun_selesai ?? now;
    const duration = end - r.tahun_mulai;

    return `${r.tahun_mulai} – ${r.tahun_selesai ?? 'Sekarang'} • ${
        duration === 0
            ? 'Dalam tahun yang sama'
            : `${duration} tahun`
    }`;
}

// Mengatur mode terang dan gelap
function theme(t) {
    document.documentElement.dataset.theme = t;

    $('theme').textContent =
        t === 'dark' ? 'Mode terang' : 'Mode gelap';

    $('theme').setAttribute(
        'aria-pressed',
        String(t === 'dark')
    );

    try {
        localStorage.setItem('theme', t);
    } catch {}
}

// Memuat preferensi tema
let saved = 'light';

try {
    saved = localStorage.getItem('theme') || 'light';
} catch {}

theme(saved === 'dark' ? 'dark' : 'light');

// Tombol pengaturan tema
$('theme').onclick = () => {
    theme(
        document.documentElement.dataset.theme === 'dark'
            ? 'light'
            : 'dark'
    );
};

// Tombol cetak CV
$('print').onclick = () => window.print();

// Memuat data CV dari JSON
async function init() {

    // Mengambil data terbaru tanpa cache browser
    const res = await fetch(
        './data.json?v=' + Date.now(),
        { cache: 'no-store' }
    );

    if (!res.ok) {
        throw Error('Data gagal dimuat');
    }

    const d = await res.json();
    const p = d.profil;

    // Menampilkan profil
    document.title = p.nama + ' | Portofolio';

    const profile = $('profil');

    profile.append(
        el('span', 'PERSONAL PORTFOLIO', 'eyebrow'),

        el(
            'div',
            p.nama.split(' ')
                .map(x => x[0])
                .slice(0, 2)
                .join(''),
            'avatar'
        ),

        el('h1', p.nama),
        el('p', p.tagline, 'tagline'),
        el('p', `${p.nim} • ${p.lokasi}`, 'muted'),
        el('p', p.tentang)
    );

    // Link email
    const mail = el('a', p.email);
    mail.href = 'mailto:' + p.email;

    // Link GitHub
    const gh = el('a', 'GitHub / ' + p.github);
    gh.href =
        'https://github.com/' +
        encodeURIComponent(p.github);

    const links = el('div', undefined, 'links');

    links.append(mail, gh);
    profile.append(links);

    // Footer
    $('footer').textContent =
        '© ' + new Date().getFullYear() + ' ' + p.nama;

    // Filter dan pencarian riwayat
    let filter = 'Semua';
    const buttons = [];

    function render(all = false) {
        const q = $('search').value
            .trim()
            .toLowerCase();

        const rows = d.riwayat.filter(r =>
            all || (
                (filter === 'Semua' || r.kategori === filter)
                &&
                JSON.stringify(r)
                    .toLowerCase()
                    .includes(q)
            )
        );

        $('riwayat').replaceChildren();

        $('count').textContent =
            `${rows.length} dari ${d.riwayat.length} riwayat`;

        for (const r of rows) {

            const a = el('article', undefined, 'entry');

            a.append(
                el(
                    'span',
                    r.kategori +
                    (r.jenis ? ' / ' + r.jenis : ''),
                    'eyebrow'
                ),

                el('h3', r.judul),

                el(
                    'p',
                    [r.peran, r.instansi]
                        .filter(Boolean)
                        .join(' • '),
                    'tagline'
                ),

                el('p', period(r), 'muted')
            );

            // Deskripsi riwayat
            if (r.deskripsi.length) {
                const ul = el('ul');

                r.deskripsi.forEach(x =>
                    ul.append(el('li', x))
                );

                a.append(ul);
            }

            // Teknologi proyek
            if (r.teknologi) {
                a.append(
                    el(
                        'p',
                        'Tools / teknologi: ' + r.teknologi,
                        'muted'
                    )
                );
            }

            $('riwayat').append(a);
        }

        // Jika pencarian tidak menemukan hasil
        if (!rows.length) {
            $('riwayat').append(
                el('p', 'Tidak ada riwayat yang cocok.')
            );
        }
    }

    // Membuat tombol filter
    for (const k of [
        'Semua',
        'Pendidikan',
        'Pengalaman',
        'Proyek'
    ]) {

        const b = el('button', k);

        b.type = 'button';

        b.setAttribute(
            'aria-pressed',
            String(k === filter)
        );

        b.onclick = () => {
            filter = k;

            buttons.forEach(x =>
                x.setAttribute(
                    'aria-pressed',
                    String(x === b)
                )
            );

            render();
        };

        buttons.push(b);
        $('filters').append(b);
    }

    // Pencarian real-time
    $('search').addEventListener(
        'input',
        () => render()
    );

    render();

    // Menampilkan seluruh riwayat ketika dicetak
    window.addEventListener(
        'beforeprint',
        () => render(true)
    );

    window.addEventListener(
        'afterprint',
        () => render()
    );

    // Menampilkan keterangan skor keahlian
    $('skill-note').textContent = d.catatan_skor;

    // Menampilkan keahlian dan progress bar
    for (const s of d.keahlian) {

        const [label, cls] = level(s.skor);

        const a = el('article', undefined, 'skill');

        a.append(
            el('h3', s.nama),

            el(
                'p',
                `${s.jenis} • ${label} • ${s.skor}/100`,
                cls
            )
        );

        const bar = el('progress', undefined, cls);

        bar.max = 100;
        bar.value = s.skor;

        bar.setAttribute('aria-label', s.nama);

        a.append(bar);

        $('keahlian').append(a);
    }

    // Menampilkan prestasi dan sertifikasi
    for (const k of ['prestasi', 'sertifikasi']) {

        for (const x of d[k]) {

            const a = el('article', undefined, 'entry');

            a.append(
                el('h3', x.judul),

                el(
                    'p',
                    `${x.tahun} • ${x.instansi || x.keterangan}`,
                    'muted'
                )
            );

            $(k).append(a);
        }
    }
}

// Menangani kesalahan pemuatan data
init().catch(e => {
    $('error').textContent =
        'Gagal memuat CV. Jalankan melalui server HTTP atau GitHub Pages. '
        + e.message;
});
