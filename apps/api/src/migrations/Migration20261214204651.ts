import { Migration } from '@mikro-orm/migrations';

export class Migration20261214204651 extends Migration {

  override name = 'Migration20261214204651';

  override up(): void | Promise<void> {
    this.addSql(`create table \`authors\` (\`id\` integer not null primary key autoincrement, \`name\` text not null, \`name_key\` text not null);`);
    this.addSql(`create unique index \`authors_name_key_unique\` on \`authors\` (\`name_key\`);`);

    this.addSql(`create table \`series\` (\`id\` integer not null primary key autoincrement, \`name\` text not null, \`name_key\` text not null, \`author_id\` integer null, constraint \`series_author_id_foreign\` foreign key (\`author_id\`) references \`authors\` (\`id\`) on delete set null);`);
    this.addSql(`create unique index \`series_name_key_unique\` on \`series\` (\`name_key\`);`);
    this.addSql(`create index \`series_author_id_index\` on \`series\` (\`author_id\`);`);

    this.addSql(`create table \`users\` (\`id\` integer not null primary key autoincrement, \`username\` text not null, \`display_name\` text not null, \`password_hash\` text not null, \`is_admin\` integer not null default false, \`created_at\` datetime not null);`);
    this.addSql(`create unique index \`users_username_unique\` on \`users\` (\`username\`);`);

    this.addSql(`create table \`books\` (\`id\` integer not null primary key autoincrement, \`title\` text not null, \`series_id\` integer null, \`series_position\` real null, \`page_count\` integer null, \`cover_url\` text null, \`created_by_id\` integer null, \`created_at\` datetime not null, \`updated_at\` datetime not null, constraint \`books_series_id_foreign\` foreign key (\`series_id\`) references \`series\` (\`id\`) on delete set null, constraint \`books_created_by_id_foreign\` foreign key (\`created_by_id\`) references \`users\` (\`id\`) on delete set null);`);
    this.addSql(`create index \`books_title_index\` on \`books\` (\`title\`);`);
    this.addSql(`create index \`books_series_id_index\` on \`books\` (\`series_id\`);`);
    this.addSql(`create index \`books_created_by_id_index\` on \`books\` (\`created_by_id\`);`);

    this.addSql(`create table \`reading_entries\` (\`id\` integer not null primary key autoincrement, \`user_id\` integer not null, \`book_id\` integer not null, \`status\` text check (\`status\` in ('want', 'reading', 'finished', 'dnf')) not null, \`date_started\` text null, \`date_finished\` text null, \`rating\` integer null, \`notes\` text null, \`created_at\` datetime not null, \`updated_at\` datetime not null, constraint \`reading_entries_user_id_foreign\` foreign key (\`user_id\`) references \`users\` (\`id\`) on delete cascade, constraint \`reading_entries_book_id_foreign\` foreign key (\`book_id\`) references \`books\` (\`id\`) on delete cascade);`);
    this.addSql(`create index \`reading_entries_user_id_index\` on \`reading_entries\` (\`user_id\`);`);
    this.addSql(`create index \`reading_entries_book_id_index\` on \`reading_entries\` (\`book_id\`);`);
    this.addSql(`create index \`reading_entries_status_index\` on \`reading_entries\` (\`status\`);`);
    this.addSql(`create unique index \`reading_entries_user_id_book_id_unique\` on \`reading_entries\` (\`user_id\`, \`book_id\`);`);

    this.addSql(`create table \`book_authors\` (\`id\` integer not null primary key autoincrement, \`book_id\` integer not null, \`author_id\` integer not null, constraint \`book_authors_book_id_foreign\` foreign key (\`book_id\`) references \`books\` (\`id\`) on update cascade on delete cascade, constraint \`book_authors_author_id_foreign\` foreign key (\`author_id\`) references \`authors\` (\`id\`) on update cascade on delete cascade);`);
    this.addSql(`create index \`book_authors_book_id_index\` on \`book_authors\` (\`book_id\`);`);
    this.addSql(`create index \`book_authors_author_id_index\` on \`book_authors\` (\`author_id\`);`);
  }

}
