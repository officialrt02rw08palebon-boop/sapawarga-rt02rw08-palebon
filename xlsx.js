/* xlsx.js: penulis dan pembaca berkas Excel (.xlsx) mini, tanpa pustaka luar.
   XlsxMini.tulis(namaSheet, baris, { teks: [indeks kolom] })  -> Blob .xlsx (baris pertama = judul kolom, tebal dan dibekukan)
   XlsxMini.baca(arrayBuffer)                                  -> Promise<Array<Array<string>>> (sheet pertama; semua sel jadi teks,
                                                                  tanggal Excel menjadi YYYY-MM-DD)
   Kolom "teks" (NIK, No. KK, WA) diformat sebagai teks agar angka panjang tidak berubah jadi 3,37E+15 saat diedit di Excel.
   Sel teks ditulis sebagai teks murni, jadi isi yang diawali = + - @ tidak pernah dijalankan sebagai rumus. */
(function () {
  'use strict';
  var ENC = new TextEncoder(), DEC = new TextDecoder('utf-8');
  var BATAS_BERKAS = 10 * 1024 * 1024, BATAS_ISI = 30 * 1024 * 1024, BATAS_KOLOM = 200;
  var NS_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

  function gabung(bagian) {
    var n = 0, i, o, p = 0;
    for (i = 0; i < bagian.length; i++) n += bagian[i].length;
    o = new Uint8Array(n);
    for (i = 0; i < bagian.length; i++) { o.set(bagian[i], p); p += bagian[i].length; }
    return o;
  }

  /* ===== Menulis ===== */
  var TABEL = (function () {
    var t = new Uint32Array(256), n, k, c;
    for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(b) { var c = 0xFFFFFFFF, i; for (i = 0; i < b.length; i++) c = TABEL[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }

  function buatZip(berkas) {                                   // ZIP tanpa kompresi (metode "store"), cukup untuk data RT
    var bagian = [], pusat = [], offset = 0, now = new Date(), ukuranPusat = 0;
    var jam = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    var tgl = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    berkas.forEach(function (f) {
      var nama = ENC.encode(f.nama), crc = crc32(f.data), ukuran = f.data.length;
      var h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, jam, true); h.setUint16(12, tgl, true); h.setUint32(14, crc, true); h.setUint32(18, ukuran, true);
      h.setUint32(22, ukuran, true); h.setUint16(26, nama.length, true); h.setUint16(28, 0, true);
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
      c.setUint16(10, 0, true); c.setUint16(12, jam, true); c.setUint16(14, tgl, true); c.setUint32(16, crc, true);
      c.setUint32(20, ukuran, true); c.setUint32(24, ukuran, true); c.setUint16(28, nama.length, true); c.setUint32(42, offset, true);
      bagian.push(new Uint8Array(h.buffer), nama, f.data);
      pusat.push(new Uint8Array(c.buffer), nama);
      offset += 30 + nama.length + ukuran; ukuranPusat += 46 + nama.length;
    });
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, berkas.length, true); e.setUint16(10, berkas.length, true);
    e.setUint32(12, ukuranPusat, true); e.setUint32(16, offset, true);
    return gabung(bagian.concat(pusat, [new Uint8Array(e.buffer)]));
  }

  function esc(s) {
    return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function hurufKolom(i) { var s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; }
  var XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  var NS_UTAMA = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';

  function tulis(namaSheet, baris, opsi) {
    var teks = (opsi && opsi.teks) || [], lebar = [], maks = 1, kolom = '', data;
    baris.forEach(function (r) {
      r.forEach(function (v, i) { var n = String(v == null ? '' : v).length; if (!lebar[i] || n > lebar[i]) lebar[i] = n; });
      if (r.length > maks) maks = r.length;
    });
    for (var i = 0; i < maks; i++) {
      kolom += '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + Math.max(8, Math.min(50, (lebar[i] || 0) + 2)) + '" customWidth="1"' + (teks.indexOf(i) >= 0 ? ' style="2"' : '') + '/>';
    }
    data = baris.map(function (r, y) {
      return '<row r="' + (y + 1) + '">' + r.map(function (v, x) {
        if (v == null || v === '') return '';
        var ref = hurufKolom(x) + (y + 1), gaya = y === 0 ? ' s="1"' : (teks.indexOf(x) >= 0 ? ' s="2"' : '');
        if (typeof v === 'number' && isFinite(v) && y > 0) return '<c r="' + ref + '"' + gaya + '><v>' + v + '</v></c>';
        return '<c r="' + ref + '"' + gaya + ' t="inlineStr"><is><t xml:space="preserve">' + esc(v) + '</t></is></c>';
      }).join('') + '</row>';
    }).join('');
    var sheet = XML + '<worksheet xmlns="' + NS_UTAMA + '"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="15"/><cols>' + kolom + '</cols><sheetData>' + data + '</sheetData></worksheet>';
    var gayaXml = XML + '<styleSheet xmlns="' + NS_UTAMA + '"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
      '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8EEF6"/><bgColor indexed="64"/></patternFill></fill></fills>' +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
      '<xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    var nama = String(namaSheet || 'Data').replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31) || 'Data';
    var berkas = [
      ['[Content_Types].xml', XML + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
      ['_rels/.rels', XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + NS_REL + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', XML + '<workbook xmlns="' + NS_UTAMA + '" xmlns:r="' + NS_REL + '"><sheets><sheet name="' + esc(nama) + '" sheetId="1" r:id="rId1"/></sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', XML + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + NS_REL + '/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="' + NS_REL + '/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', gayaXml],
      ['xl/worksheets/sheet1.xml', sheet]
    ].map(function (b) { return { nama: b[0], data: ENC.encode(b[1]) }; });
    return new Blob([buatZip(berkas)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  /* ===== Membaca ===== */
  function bacaZip(buf) {
    var b = new Uint8Array(buf), v = new DataView(buf), e = -1, i, k, p, n, ent = {};
    for (i = b.length - 22; i >= Math.max(0, b.length - 22 - 65535); i--) { if (v.getUint32(i, true) === 0x06054b50) { e = i; break; } }
    if (e < 0) throw new Error('Ini bukan berkas Excel (.xlsx) yang valid.');
    n = v.getUint16(e + 10, true); p = v.getUint32(e + 16, true);
    for (k = 0; k < n; k++) {
      if (p + 46 > b.length || v.getUint32(p, true) !== 0x02014b50) throw new Error('Berkas Excel rusak.');
      var pn = v.getUint16(p + 28, true), pe = v.getUint16(p + 30, true), pk = v.getUint16(p + 32, true);
      if (p + 46 + pn > b.length) throw new Error('Berkas Excel rusak.');
      ent[DEC.decode(b.subarray(p + 46, p + 46 + pn))] = { flag: v.getUint16(p + 8, true), metode: v.getUint16(p + 10, true), kom: v.getUint32(p + 20, true), asli: v.getUint32(p + 24, true), off: v.getUint32(p + 42, true) };
      p += 46 + pn + pe + pk;
    }
    return { b: b, v: v, ent: ent };
  }
  function inflate(data) {
    var ds = new DecompressionStream('deflate-raw'), w = ds.writable.getWriter(), r = ds.readable.getReader(), bagian = [], total = 0;
    w.write(data).catch(function () { /* galat dilaporkan lewat pembaca */ }); w.close().catch(function () { /* idem */ });
    return (function lagi() {
      return r.read().then(function (x) {
        if (x.done) return gabung(bagian);
        total += x.value.length;
        if (total > BATAS_ISI) { r.cancel(); throw new Error('Isi berkas Excel terlalu besar.'); }
        bagian.push(x.value); return lagi();
      });
    })();
  }
  function ambil(z, nama) {
    var e = z.ent[nama]; if (!e) return Promise.resolve(null);
    if (e.flag & 1) throw new Error('Berkas Excel dilindungi kata sandi. Simpan tanpa kata sandi lalu coba lagi.');
    if (e.asli === 0xFFFFFFFF || e.kom === 0xFFFFFFFF) throw new Error('Berkas Excel terlalu besar.');
    if (z.v.getUint32(e.off, true) !== 0x04034b50) throw new Error('Berkas Excel rusak.');
    var mulai = e.off + 30 + z.v.getUint16(e.off + 26, true) + z.v.getUint16(e.off + 28, true), data = z.b.subarray(mulai, mulai + e.kom);
    if (e.asli > BATAS_ISI) throw new Error('Isi berkas Excel terlalu besar.');
    if (e.metode === 0) return Promise.resolve(data);
    if (e.metode !== 8) throw new Error('Jenis kompresi berkas Excel tidak didukung.');
    if (typeof DecompressionStream !== 'function') throw new Error('Browser ini belum bisa membaca Excel. Perbarui browser Anda.');
    return inflate(data);
  }
  function xml(bytes) {
    var teks = DEC.decode(bytes);
    if (/<!DOCTYPE|<!ENTITY/i.test(teks)) throw new Error('Berkas Excel ditolak karena tidak aman.');
    var d = new DOMParser().parseFromString(teks, 'application/xml');
    if (d.getElementsByTagName('parsererror').length) throw new Error('Isi berkas Excel rusak.');
    return d;
  }
  function semua(node, nama) { return Array.prototype.slice.call(node.getElementsByTagNameNS('*', nama)); }
  function anak(node, nama) { return Array.prototype.filter.call(node.childNodes, function (c) { return c.localName === nama; }); }
  function teksSI(si) {                                          // teks biasa maupun rich text; fonetik diabaikan
    var s = '';
    anak(si, 't').forEach(function (t) { s += t.textContent; });
    anak(si, 'r').forEach(function (r) { anak(r, 't').forEach(function (t) { s += t.textContent; }); });
    return s;
  }
  function tanggalBuiltin(id) { return (id >= 14 && id <= 17) || id === 22 || (id >= 27 && id <= 36) || (id >= 50 && id <= 58); }
  function tanggalKustom(kode) { return /[dy]/i.test(String(kode || '').replace(/"[^"]*"|\[[^\]]*\]|\\./g, '')); }
  function gayaTanggal(doc) {                                    // indeks gaya (s="n") -> apakah format tanggal
    var hasil = [], kode = {};
    if (!doc) return hasil;
    semua(doc, 'numFmt').forEach(function (f) { kode[f.getAttribute('numFmtId')] = f.getAttribute('formatCode'); });
    var xfs = semua(doc, 'cellXfs')[0];
    if (xfs) anak(xfs, 'xf').forEach(function (xf, i) { var id = Number(xf.getAttribute('numFmtId') || 0); hasil[i] = tanggalBuiltin(id) || (id >= 164 && tanggalKustom(kode[id])); });
    return hasil;
  }
  function nol(n) { return n < 10 ? '0' + n : String(n); }
  function serialKeTanggal(n, tahun1904) {
    var d = new Date(tahun1904 ? Date.UTC(1904, 0, 1 + Math.floor(n)) : Date.UTC(1899, 11, 30 + Math.floor(n)));
    return d.getUTCFullYear() + '-' + nol(d.getUTCMonth() + 1) + '-' + nol(d.getUTCDate());
  }
  function kolomKeIndeks(ref) {
    var m = /^([A-Za-z]+)/.exec(ref || ''), i, n = 0;
    if (!m) return -1;
    for (i = 0; i < m[1].length; i++) n = n * 26 + (m[1].toUpperCase().charCodeAt(i) - 64);
    return n - 1;
  }
  function nilaiSel(c, bersama, gayaTgl, tahun1904) {
    var tipe = c.getAttribute('t'), v = anak(c, 'v')[0], teks = v ? v.textContent : '';
    if (tipe === 'inlineStr') { var is = anak(c, 'is')[0]; return is ? teksSI(is) : ''; }
    if (tipe === 's') return bersama[Number(teks)] || '';
    if (tipe === 'b') return teks === '1' ? 'TRUE' : 'FALSE';
    if (tipe === 'e') return '';
    if (tipe === 'd') return teks.slice(0, 10);
    if (tipe === 'str') return teks;
    if (teks === '') return '';
    var n = Number(teks);
    if (!isFinite(n)) return teks;
    if (gayaTgl[Number(c.getAttribute('s') || 0)]) return serialKeTanggal(n, tahun1904);
    return Math.abs(n) < 1e21 && Math.floor(n) === n ? n.toFixed(0) : String(n);
  }
  function baca(buf) {
    return Promise.resolve().then(function () {
      if (!buf || buf.byteLength > BATAS_BERKAS) throw new Error('Berkas Excel terlalu besar (maksimal 10 MB).');
      var z = bacaZip(buf);
      return Promise.all([ambil(z, 'xl/workbook.xml'), ambil(z, 'xl/_rels/workbook.xml.rels'), ambil(z, 'xl/sharedStrings.xml'), ambil(z, 'xl/styles.xml')]).then(function (h) {
        if (!h[0]) throw new Error('Ini bukan berkas Excel (.xlsx) yang valid.');
        var wb = xml(h[0]), sheet = semua(wb, 'sheet')[0], tahun1904 = false, jalur = 'xl/worksheets/sheet1.xml';
        var wbPr = semua(wb, 'workbookPr')[0]; if (wbPr) tahun1904 = /^(1|true)$/i.test(wbPr.getAttribute('date1904') || '');
        if (sheet && h[1]) {
          var rid = sheet.getAttributeNS(NS_REL, 'id') || sheet.getAttribute('r:id');
          semua(xml(h[1]), 'Relationship').forEach(function (r) {
            if (r.getAttribute('Id') === rid) { var t = r.getAttribute('Target') || ''; jalur = t.charAt(0) === '/' ? t.slice(1) : 'xl/' + t; }
          });
        }
        var bersama = h[2] ? semua(xml(h[2]), 'si').map(teksSI) : [], gayaTgl = gayaTanggal(h[3] ? xml(h[3]) : null);
        return ambil(z, jalur).then(function (lembar) {
          if (!lembar) throw new Error('Lembar kerja pertama tidak ditemukan.');
          var hasil = [];
          semua(xml(lembar), 'row').forEach(function (row) {
            var baris = [], urut = 0;
            anak(row, 'c').forEach(function (c) {
              var k = kolomKeIndeks(c.getAttribute('r')); if (k < 0) k = urut; urut = k + 1;
              if (k >= BATAS_KOLOM) return;
              var s = nilaiSel(c, bersama, gayaTgl, tahun1904);
              while (baris.length < k) baris.push('');
              baris[k] = s;
            });
            if (baris.some(function (x) { return String(x).trim(); })) hasil.push(baris);
          });
          return hasil;
        });
      });
    });
  }

  window.XlsxMini = { tulis: tulis, baca: baca };
})();
