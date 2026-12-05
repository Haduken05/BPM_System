-- customers can be hidden instead of deleted (orders keep pointing to them)
alter table suki add column active boolean not null default true;
