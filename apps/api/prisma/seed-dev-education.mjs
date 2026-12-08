import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import pg from 'pg';

if (existsSync('.env')) process.loadEnvFile('.env');

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to run dev education seed when NODE_ENV=production.');
  process.exit(1);
}

if (process.env.ALLOW_DEV_SEED !== '1') {
  console.error('Set ALLOW_DEV_SEED=1 to confirm this targets the Supabase dev environment.');
  process.exit(1);
}

const directUrl = process.env.DIRECT_URL;
const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const initialPassword = process.env.DEV_ADMIN_INITIAL_PASSWORD ?? '';
const emailDomain = (process.env.DEV_ADMIN_EMAIL_DOMAIN ?? 'pulih-dev.example.com').trim().toLowerCase();

if (!directUrl || !supabaseUrl || !serviceRoleKey) {
  console.error('DIRECT_URL, SUPABASE_URL, and SUPABASE_SERVICE_ROLE_KEY are required.');
  process.exit(1);
}

if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(emailDomain)) {
  console.error('DEV_ADMIN_EMAIL_DOMAIN must be a valid domain name.');
  process.exit(1);
}

const adminAccounts = [
  { username: 'admineln', email: `admineln@${emailDomain}` },
  { username: 'adminiqbal', email: `adminiqbal@${emailDomain}` },
  { username: 'adminsatria', email: `adminsatria@${emailDomain}` },
];

const roles = [
  ['USER', 'User'],
  ['PARTNER', 'Partner'],
  ['PROFESSIONAL', 'Professional'],
  ['MODERATOR', 'Moderator'],
  ['ADMIN', 'Admin'],
];

const seedArticles = [
  {
    slug: 'memahami-pola-candu-judi-online',
    categorySlug: 'kenali-judol',
    kind: 'INTERNAL',
    authorUsername: 'admineln',
    reviewerUsername: 'adminiqbal',
    title: 'Memahami Cara Kerja Judi Online dan Mengapa Sulit Berhenti',
    summary:
      'Ringkasan non-klinis mengenai mekanisme imbalan acak pada judi online, ilusi balik modal, dan alasan dorongan sering muncul saat tekanan keuangan meningkat.',
    body: [
      'Banyak orang mengira judi online hanya soal kurang disiplin. Pada kenyataannya, permainan taruhan daring dirancang dengan imbalan acak yang membuat otak terus mengejar sensasi menang kecil meski total kerugian terus bertambah.',
      'Salah satu jebakan paling umum adalah dorongan untuk mengejar kekalahan atau balik modal. Setiap kali kalah, muncul pikiran bahwa satu putaran lagi akan menutup utang sebelumnya. Pola ini justru memperbesar kerugian dan menambah tekanan mental.',
      'Langkah awal yang realistis adalah mengenali pemicu pribadi, seperti stres pekerjaan, rasa bosan di malam hari, atau tekanan tagihan. Mencatat pemicu harian membantu melihat pola secara objektif tanpa menyalahkan diri secara berlebihan.',
      'Informasi ini bersifat edukasi umum dan bukan diagnosis medis. Jika dorongan terasa berat atau mengganggu keseharian, pertimbangkan menghubungi layanan konseling resmi.',
    ].join('\n\n'),
    sources: [
      {
        title: 'Layanan Konseling dan Dukungan Kesehatan Jiwa Healing119',
        publisher: 'Kementerian Kesehatan RI',
        url: 'https://healing119.id/',
      },
      {
        title: 'Edukasi Literasi dan Pengelolaan Keuangan Masyarakat',
        publisher: 'Otoritas Jasa Keuangan (OJK)',
        url: 'https://sikapiuangmu.ojk.go.id/',
      },
    ],
  },
  {
    slug: 'langkah-praktis-saat-dorongan-muncul',
    categorySlug: 'pemulihan',
    kind: 'INTERNAL',
    authorUsername: 'adminiqbal',
    reviewerUsername: 'adminsatria',
    title: 'Langkah Praktis Memberi Jeda Saat Dorongan Berjudi Muncul',
    summary:
      'Panduan bantu diri sederhana untuk menunda tindakan impulsif selama beberapa menit, menjauhkan akses transaksi cepat, dan kembali ke rutinitas harian yang terukur.',
    body: [
      'Dorongan untuk membuka situs atau aplikasi taruhan biasanya memuncak dalam waktu singkat, lalu berangsur turun bila tidak langsung diikuti. Memberi jeda 10 sampai 15 menit sering kali cukup untuk memutus respons otomatis.',
      'Mulailah dengan memutus akses paling dekat: tutup peramban, letakkan ponsel di ruangan lain, dan tarik napas perlahan. Alihkan fokus ke aktivitas fisik ringan seperti minum air, berjalan sebentar, atau merapikan meja.',
      'Catat kondisi yang memicu dorongan itu di check-in harian Nyala. Jika sempat terjadi kekambuhan, fokuslah pada evaluasi jujur dan langkah berikutnya, bukan menghukum diri sendiri. Pemulihan adalah proses bertahap.',
      'Panduan ini merupakan edukasi bantu diri non-klinis dan bukan pengganti terapi profesional.',
    ].join('\n\n'),
    sources: [
      {
        title: 'Informasi Layanan Kesehatan Jiwa dan Rujukan Resmi',
        publisher: 'Kementerian Kesehatan RI',
        url: 'https://healing119.id/',
      },
    ],
  },
  {
    slug: 'kanal-bantuan-resmi-dan-pelaporan-judi-online',
    categorySlug: 'dukungan',
    kind: 'EXTERNAL',
    authorUsername: 'adminsatria',
    reviewerUsername: 'admineln',
    title: 'Mengenal Kanal Bantuan Resmi dan Pelaporan Konten Judi Online',
    summary:
      'Ringkasan jalur dukungan kesehatan jiwa resmi pemerintah serta kanal pelaporan konten dan rekening terindikasi judi online di Indonesia.',
    body: [
      'Kamu tidak harus menghadapi tekanan akibat judi online sendirian. Untuk dukungan psikologis dan rujukan tenaga profesional di Indonesia, layanan Healing119 dari Kementerian Kesehatan menyediakan informasi kontak dan konseling resmi.',
      'Apabila kamu menemukan tautan promosi, akun media sosial, atau situs yang menyebarkan judi online, pelaporan dapat diarahkan melalui kanal resmi AduanKonten milik Kementerian Komunikasi dan Digital tanpa perlu membuka situs taruhannya.',
      'Jika menemukan rekening yang diduga terkait aktivitas ilegal, masyarakat juga dapat memeriksa dan melaporkan melalui layanan resmi CekRekening. Selalu jaga data pribadi dan hindari tautan tidak resmi yang menjanjikan pemulihan dana instan.',
    ].join('\n\n'),
    sources: [
      {
        title: 'Layanan Konseling Kesehatan Jiwa Healing119',
        publisher: 'Kementerian Kesehatan RI',
        url: 'https://healing119.id/',
      },
      {
        title: 'Kanal Pelaporan Konten Negatif AduanKonten',
        publisher: 'Kementerian Komunikasi dan Digital RI',
        url: 'https://aduankonten.id/',
      },
      {
        title: 'Layanan Pelaporan dan Cek Rekening',
        publisher: 'Kementerian Komunikasi dan Digital RI',
        url: 'https://cekrekening.id/',
      },
    ],
  },
  {
    slug: 'mengenali-pemicu-rawan-dan-pengalihan',
    categorySlug: 'kenali-judol',
    kind: 'INTERNAL',
    authorUsername: 'admineln',
    reviewerUsername: 'adminiqbal',
    title: 'Mengenali Pemicu Rawan dan Menyiapkan Pengalihan',
    summary:
      'Latihan sederhana memetakan situasi yang sering memunculkan dorongan, lalu menyiapkan satu tindakan pengalihan yang bisa dipakai lebih awal.',
    body: [
      'Dorongan berjudi jarang muncul tiba-tiba tanpa konteks. Sering ada situasi yang berulang, seperti malam sepi, tekanan tagihan, atau selesai menerima uang. Memetakan situasi itu membantu melihat polanya secara tenang tanpa menyalahkan diri.',
      'Coba catat tiga situasi yang paling sering memicu dorongan dalam sepekan terakhir. Untuk setiap situasi, tuliskan satu tindakan pengalihan yang bisa dilakukan lebih awal, misalnya menjauhkan ponsel dari jangkauan, berjalan keluar sebentar, atau menghubungi orang yang kamu percaya.',
      'Rencana kecil yang realistis lebih mudah dijalankan daripada aturan besar yang kaku. Jika satu tindakan tidak berhasil, itu bukan kegagalan, hanya informasi untuk mencoba pendekatan lain di kesempatan berikutnya.',
      'Informasi ini bersifat edukasi umum dan bukan diagnosis medis. Jika dorongan terasa berat atau mengganggu keseharian, pertimbangkan menghubungi layanan konseling resmi.',
    ].join('\n\n'),
    sources: [
      {
        title: 'Layanan Konseling dan Dukungan Kesehatan Jiwa Healing119',
        publisher: 'Kementerian Kesehatan RI',
        url: 'https://healing119.id/',
      },
    ],
  },
  {
    slug: 'menghadapi-kekambuhan-tanpa-rasa-bersalah',
    categorySlug: 'pemulihan',
    kind: 'INTERNAL',
    authorUsername: 'adminiqbal',
    reviewerUsername: 'adminsatria',
    title: 'Menghadapi Kekambuhan Tanpa Rasa Bersalah',
    summary:
      'Cara mencatat kekambuhan apa adanya agar proses pemulihan tetap jujur, tanpa menghapus pencapaian sebelumnya dan tanpa menghukum diri berlebihan.',
    body: [
      'Kekambuhan bisa membuat seseorang merasa seluruh usahanya hilang. Padahal pemulihan berjalan bertahap, dan satu hari yang berat tidak menghapus kemajuan yang sudah tercatat sebelumnya.',
      'Setelah kekambuhan, langkah yang paling membantu adalah mencatat apa yang terjadi apa adanya: situasi sebelum dorongan muncul, kondisi perasaan saat itu, dan apa yang bisa dicoba lain kali. Catatan jujur lebih berguna daripada penilaian yang menghukum.',
      'Jika rasa bersalah terasa menekan, bagi beban itu dengan orang yang kamu percaya atau dengan konselor resmi. Meminta bantuan bukan tanda lemah, melainkan bagian dari proses pemulihan yang wajar.',
      'Panduan ini merupakan edukasi bantu diri non-klinis dan bukan pengganti terapi profesional.',
    ].join('\n\n'),
    sources: [
      {
        title: 'Informasi Layanan Kesehatan Jiwa dan Rujukan Resmi',
        publisher: 'Kementerian Kesehatan RI',
        url: 'https://healing119.id/',
      },
    ],
  },
  {
    slug: 'menata-ulang-cicilan-tanpa-menambah-utang',
    categorySlug: 'pemulihan',
    kind: 'INTERNAL',
    authorUsername: 'adminsatria',
    reviewerUsername: 'admineln',
    title: 'Menata Ulang Cicilan Tanpa Menambah Utang Baru',
    summary:
      'Langkah manual memisahkan pokok utang dari bunga dan biaya, menyusun prioritas pembayaran, dan menghindari tawaran pinjaman yang memperberat beban.',
    body: [
      'Saat banyak tagihan menumpuk, langkah pertama adalah memisahkan pokok utang dari bunga dan biaya tambahan. Mencatat keduanya secara terpisah membuat gambaran beban menjadi lebih jelas dan mudah diprioritaskan.',
      'Susun daftar utang berdasarkan prioritas sederhana, misalnya tanggal jatuh tempo atau beban bunga. Catat setiap pembayaran secara manual agar tidak terjadi hitungan ganda, dan tandai pembayaran yang benar-benar sudah dilakukan.',
      'Hindari menutupi utang lama dengan pinjaman baru yang belum jelas syaratnya. Jika perlu, hubungi layanan literasi keuangan resmi untuk memahami pilihan yang aman, dan jangan bagikan data pribadi kepada pihak yang menjanjikan pelunasan instan.',
      'Informasi ini bersifat edukasi umum dan tidak merupakan saran keuangan pribadi.',
    ].join('\n\n'),
    sources: [
      {
        title: 'Edukasi Literasi dan Pengelolaan Keuangan Masyarakat',
        publisher: 'Otoritas Jasa Keuangan (OJK)',
        url: 'https://sikapiuangmu.ojk.go.id/',
      },
    ],
  },
  {
    slug: 'mengenali-kanal-bantuan-dan-kapan-menghubungi-profesional',
    categorySlug: 'dukungan',
    kind: 'EXTERNAL',
    authorUsername: 'admineln',
    reviewerUsername: 'adminsatria',
    title: 'Mengenali Kanal Bantuan dan Kapan Menghubungi Profesional',
    summary:
      'Ringkasan kapan sebaiknya mencari bantuan profesional serta kanal resmi yang bisa dihubungi untuk dukungan kesehatan jiwa di Indonesia.',
    body: [
      'Tidak semua beban perlu dijalani sendirian. Jika dorongan berjudi mulai mengganggu pekerjaan, hubungan, atau tidur, mencari bantuan profesional adalah langkah yang masuk akal dan bukan tanda menyerah.',
      'Untuk dukungan psikologis dan rujukan tenaga profesional, layanan Healing119 dari Kementerian Kesehatan menyediakan informasi kontak dan konseling resmi yang dapat dihubungi.',
      'Selain itu, menjaga kanal pelaporan resmi seperti AduanKonten untuk konten promosi judi dan CekRekening untuk rekening terindikasi ilegal membantu menutup akses ke sumber masalah. Selalu gunakan hanya tautan resmi dan hindari pihak yang menjanjikan pemulihan dana instan.',
    ].join('\n\n'),
    sources: [
      {
        title: 'Layanan Konseling Kesehatan Jiwa Healing119',
        publisher: 'Kementerian Kesehatan RI',
        url: 'https://healing119.id/',
      },
      {
        title: 'Kanal Pelaporan Konten Negatif AduanKonten',
        publisher: 'Kementerian Komunikasi dan Digital RI',
        url: 'https://aduankonten.id/',
      },
    ],
  },
];

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function findAuthUsersByEmail() {
  const map = new Map();
  let page = 1;
  const perPage = 200;
  for (;;) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) throw new Error(`Supabase listUsers failed: ${error.message}`);
    const users = data?.users ?? [];
    for (const user of users) {
      if (user.email) map.set(user.email.toLowerCase(), user.id);
    }
    if (users.length < perPage) break;
    page += 1;
  }
  return map;
}

async function ensureAdminAuthUsers() {
  const existing = await findAuthUsersByEmail();
  const resolved = new Map();
  let createdCount = 0;

  for (const account of adminAccounts) {
    const foundId = existing.get(account.email);
    if (foundId) {
      resolved.set(account.username, foundId);
      continue;
    }
    if (initialPassword.length < 12) {
      throw new Error(
        'DEV_ADMIN_INITIAL_PASSWORD (min 12 chars) is required to create missing dev admin accounts.',
      );
    }
    const { data, error } = await supabase.auth.admin.createUser({
      email: account.email,
      password: initialPassword,
      email_confirm: true,
      user_metadata: { seeded_dev_admin: true, username: account.username },
    });
    if (error || !data?.user?.id) {
      throw new Error(`Failed creating auth user ${account.username}: ${error?.message ?? 'unknown'}`);
    }
    resolved.set(account.username, data.user.id);
    createdCount += 1;
  }

  return { resolved, createdCount };
}

const client = new pg.Client({ connectionString: directUrl });

try {
  const { resolved: authIds, createdCount } = await ensureAdminAuthUsers();
  await client.connect();
  await client.query('BEGIN');

  for (const [code, label] of roles) {
    await client.query(
      'INSERT INTO pulih_private.roles (id, code, label) VALUES ($1, $2, $3) ON CONFLICT (code) DO NOTHING',
      [randomUUID(), code, label],
    );
  }

  const roleRows = await client.query(
    "SELECT id, code FROM pulih_private.roles WHERE code IN ('USER', 'ADMIN')",
  );
  const roleMap = new Map(roleRows.rows.map((row) => [row.code, row.id]));
  const userRoleId = roleMap.get('USER');
  const adminRoleId = roleMap.get('ADMIN');
  if (!userRoleId || !adminRoleId) {
    throw new Error('USER and ADMIN roles must exist before seeding admin profiles.');
  }

  const profileIds = new Map();
  const now = new Date();

  for (const account of adminAccounts) {
    const authUserId = authIds.get(account.username);
    const existingProfile = await client.query(
      'SELECT id FROM pulih_private.profiles WHERE auth_user_id = $1::uuid',
      [authUserId],
    );

    let profileId;
    if (existingProfile.rows.length > 0) {
      profileId = existingProfile.rows[0].id;
    } else {
      profileId = randomUUID();
      await client.query(
        `INSERT INTO pulih_private.profiles
          (id, auth_user_id, username, timezone, adult_confirmed_at, status, locale, created_at, updated_at)
         VALUES ($1::uuid, $2::uuid, $3, 'Asia/Jakarta', $4, 'ACTIVE', 'id', $4, $4)`,
        [profileId, authUserId, account.username, now],
      );
    }

    profileIds.set(account.username, profileId);

    for (const roleId of [userRoleId, adminRoleId]) {
      await client.query(
        `INSERT INTO pulih_private.user_roles (user_id, role_id)
         VALUES ($1::uuid, $2::uuid)
         ON CONFLICT (user_id, role_id) DO NOTHING`,
        [profileId, roleId],
      );
    }
  }

  const categoryRows = await client.query(
    'SELECT id, slug FROM pulih_private.article_categories',
  );
  const categoryMap = new Map(categoryRows.rows.map((row) => [row.slug, row.id]));

  let insertedArticles = 0;
  for (const item of seedArticles) {
    const categoryId = categoryMap.get(item.categorySlug);
    if (!categoryId) {
      throw new Error(`Missing article category slug: ${item.categorySlug}`);
    }
    const authorId = profileIds.get(item.authorUsername);
    const reviewerId = profileIds.get(item.reviewerUsername);
    if (!authorId || !reviewerId || authorId === reviewerId) {
      throw new Error(`Invalid author/reviewer pair for article: ${item.slug}`);
    }

    const articleId = randomUUID();
    const insertResult = await client.query(
      `INSERT INTO pulih_private.articles (
        id, category_id, kind, slug, title, summary, body, sources,
        author_id, editorial_reviewer_id, requires_clinical_review,
        status, revision, reviewed_at, published_at, created_at, updated_at
      ) VALUES (
        $1::uuid, $2::uuid, $3::pulih_private."ArticleKind", $4, $5, $6, $7, $8::jsonb,
        $9::uuid, $10::uuid, false,
        'PUBLISHED', 1, $11, $11, $11, $11
      ) ON CONFLICT (slug) DO NOTHING
      RETURNING id`,
      [
        articleId,
        categoryId,
        item.kind,
        item.slug,
        item.title,
        item.summary,
        item.body,
        JSON.stringify(item.sources),
        authorId,
        reviewerId,
        now,
      ],
    );

    if (insertResult.rows.length > 0) {
      insertedArticles += 1;
      await client.query(
        `INSERT INTO pulih_private.audit_logs
          (id, actor_id, action, entity_type, entity_id, request_id, metadata, occurred_at)
         VALUES ($1::uuid, $2::uuid, 'article_published', 'article', $3::uuid, $4::uuid, $5::jsonb, $6)`,
        [
          randomUUID(),
          reviewerId,
          articleId,
          randomUUID(),
          JSON.stringify({ revision: 1, seededDev: true }),
          now,
        ],
      );
    }
  }

  await client.query('COMMIT');
  console.log(
    `Dev education seed complete: ${adminAccounts.length} admin accounts ready (${createdCount} created), ${insertedArticles} new PUBLISHED articles inserted.`,
  );
} catch (error) {
  await client.query('ROLLBACK').catch(() => {});
  const message = error instanceof Error ? error.message : 'unknown error';
  console.error(`Dev education seed failed: ${message}`);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
