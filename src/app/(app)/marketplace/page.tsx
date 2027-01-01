import type { Metadata } from "next";
import Link from "next/link";
import { Fragment, Suspense } from "react";
import { Search, SearchX } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/env";
import { getMarketplaceListings, type MarketplaceFilters } from "@/lib/data/listings";
import { getCategories, getUniversities } from "@/lib/data/reference";
import { EXPERIENCE_LABELS, FORMAT_LABELS } from "@/lib/constants";
import { DisplayAdCard } from "@/components/ads/display-ad-card";
import { InFeedAdCard } from "@/components/ads/in-feed-ad-card";
import { ListingCard } from "@/components/listings/listing-card";
import { PageHeader } from "@/components/ui/display";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form";
import {
  EmptyState,
  MigrationNotice,
  PageSkeleton,
  SetupNotice,
  isMissingSchemaError,
} from "@/components/ui/feedback";
import { canShowAdAfterList, inFeedAdPositions } from "@/lib/ad-placement";
import { getInFeedAd } from "@/lib/ads";
import { cn } from "@/lib/utils";
import type { ExperienceLevel, TeachingFormat } from "@/types/domain";

export const metadata: Metadata = { title: "Khám phá kỹ năng" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SORTS = { popular: "Phổ biến nhất", rating: "Đánh giá cao nhất", newest: "Mới đăng" } as const;

/** Turns untrusted URL query params into a validated filter object. */
function parseFilters(params: Record<string, string | string[] | undefined>): MarketplaceFilters {
  const get = (key: string) => (typeof params[key] === "string" ? (params[key] as string) : undefined);
  const format = get("format");
  const level = get("level");
  const sort = get("sort");
  const rating = Number(get("rating"));
  const university = get("university");
  const category = get("category");
  return {
    q: get("q")?.slice(0, 80) || undefined,
    category: category && /^[a-z0-9-]+$/.test(category) ? category : undefined,
    university: university && UUID.test(university) ? university : undefined,
    format: format && format in FORMAT_LABELS ? (format as TeachingFormat) : undefined,
    level: level && level in EXPERIENCE_LABELS ? (level as ExperienceLevel) : undefined,
    minRating: [3, 4, 4.5].includes(rating) ? rating : undefined,
    availableOnly: get("available") === "1",
    sort: sort && sort in SORTS ? (sort as keyof typeof SORTS) : "popular",
  };
}

async function MarketplaceContent({ searchParams }: Pick<PageProps<"/marketplace">, "searchParams">) {
  if (!isSupabaseConfigured()) return <SetupNotice />;

  const filters = parseFilters(await searchParams);
  let data;
  try {
    data = await Promise.all([getMarketplaceListings(filters), getCategories(), getUniversities()]);
  } catch (error) {
    if (isMissingSchemaError(error)) return <MigrationNotice />;
    throw error;
  }
  const [listings, categories, universities] = data;
  // Ads are only slotted in while rendering; the listings and their order are untouched.
  const ad = getInFeedAd();
  const adPositions = ad ? inFeedAdPositions(listings.length, JSON.stringify(filters)) : [];
  const hasFilters = Boolean(
    filters.q || filters.category || filters.university || filters.format || filters.level || filters.minRating || filters.availableOnly,
  );

  return (
    <div className="space-y-8">
      {/* One roomy panel holds the search, the filters and the quick category chips. */}
      <section aria-label="Tìm và lọc kỹ năng" className="brutal space-y-6 bg-surface p-5 sm:p-7">
        {/* Plain GET form: filters live in the URL, so results are shareable and work without JS. */}
        <form method="get" className="space-y-6" role="search">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" aria-hidden="true" />
              <Input
                type="search"
                name="q"
                defaultValue={filters.q}
                placeholder="Tìm kỹ năng: Canva, Excel, IELTS…"
                aria-label="Tìm theo tên kỹ năng"
                className="pl-10"
              />
            </div>
            <Button type="submit" variant="primary">
              <Search aria-hidden="true" />
              Tìm kiếm
            </Button>
          </div>

          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1">
              <Label htmlFor="filter-category">Danh mục</Label>
              <Select id="filter-category" name="category" defaultValue={filters.category ?? ""}>
                <option value="">Tất cả</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.slug}>
                    {category.name_vi}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="filter-university">Trường</Label>
              <Select id="filter-university" name="university" defaultValue={filters.university ?? ""}>
                <option value="">Tất cả</option>
                {universities.map((university) => (
                  <option key={university.id} value={university.id}>
                    {university.short_name ?? university.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="filter-format">Hình thức</Label>
              <Select id="filter-format" name="format" defaultValue={filters.format ?? ""}>
                <option value="">Tất cả</option>
                {Object.entries(FORMAT_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="filter-level">Trình độ</Label>
              <Select id="filter-level" name="level" defaultValue={filters.level ?? ""}>
                <option value="">Tất cả</option>
                {Object.entries(EXPERIENCE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="filter-rating">Đánh giá</Label>
              <Select id="filter-rating" name="rating" defaultValue={filters.minRating ? String(filters.minRating) : ""}>
                <option value="">Tất cả</option>
                <option value="3">Từ 3,0 sao</option>
                <option value="4">Từ 4,0 sao</option>
                <option value="4.5">Từ 4,5 sao</option>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-bold">
              <input
                type="checkbox"
                name="available"
                value="1"
                defaultChecked={filters.availableOnly}
                className="size-5 cursor-pointer rounded border-2 border-border accent-blue"
              />
              Chỉ hiện kỹ năng còn lịch trống
            </label>
            <div className="flex w-full items-center gap-2 sm:w-auto">
              <Label htmlFor="filter-sort" className="shrink-0">
                Sắp xếp
              </Label>
              <Select id="filter-sort" name="sort" defaultValue={filters.sort} className="min-w-0 flex-1 sm:w-48 sm:flex-none">
                {Object.entries(SORTS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
              <Button type="submit" variant="secondary">
                Áp dụng
              </Button>
            </div>
          </div>
        </form>

        <div className="space-y-3 border-t-2 border-dashed border-border/30 pt-6">
          <p className="text-xs font-extrabold tracking-widest text-muted-foreground uppercase">Lọc nhanh theo danh mục</p>
          <div className="flex flex-wrap gap-2.5" aria-label="Lọc nhanh theo danh mục">
            {categories.map((category) => {
              const active = filters.category === category.slug;
              return (
                <Link
                  key={category.id}
                  href={active ? "/marketplace" : `/marketplace?category=${category.slug}`}
                  className={cn(
                    "rounded-full border-2 border-border px-3 py-1 text-sm font-bold transition-colors",
                    active ? "bg-foreground text-background" : "bg-surface hover:bg-main",
                  )}
                >
                  {category.name_vi}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {listings.length === 0 ? (
        <EmptyState
          icon={<SearchX />}
          title={hasFilters ? "Chưa có kỹ năng nào khớp bộ lọc" : "Chưa có kỹ năng nào được đăng"}
          description={
            hasFilters
              ? "Thử bỏ bớt bộ lọc, hoặc trở thành người đầu tiên dạy kỹ năng này."
              : "Hãy là người đầu tiên chia sẻ kỹ năng của mình với cộng đồng."
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {hasFilters ? (
                <ButtonLink href="/marketplace" variant="secondary">
                  Xóa bộ lọc
                </ButtonLink>
              ) : null}
              <ButtonLink href="/teach/new">Đăng kỹ năng của bạn</ButtonLink>
            </div>
          }
        />
      ) : (
        <div className="space-y-4">
          <p className="text-sm font-bold text-muted-foreground">{listings.length} kỹ năng</p>
          <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {listings.map((listing, index) => (
              <Fragment key={listing.id}>
                <li>
                  <ListingCard listing={listing} href={`/marketplace/${listing.id}`} />
                </li>
                {ad && adPositions.includes(index + 1) ? <InFeedAdCard ad={ad} /> : null}
              </Fragment>
            ))}
          </ul>
        </div>
      )}
      {canShowAdAfterList(listings.length, adPositions) ? <DisplayAdCard /> : null}
    </div>
  );
}

export default function MarketplacePage({ searchParams }: PageProps<"/marketplace">) {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Chợ kỹ năng"
        title="Khám phá kỹ năng"
        description="Tìm một bạn sinh viên có thể dạy điều bạn muốn học. Mỗi giờ học tốn 1 Cheese."
        action={<ButtonLink href="/teach/new">Đăng kỹ năng</ButtonLink>}
      />
      <Suspense fallback={<PageSkeleton cards={6} />}>
        <MarketplaceContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
