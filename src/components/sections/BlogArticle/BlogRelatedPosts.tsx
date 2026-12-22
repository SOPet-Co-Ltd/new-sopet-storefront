import { BlogPostCard } from '@/components/organisms/BlogPostCard/BlogPostCard';
import type { BlogPostCard as BlogPostCardData } from '@/lib/seo/fetch';

type BlogRelatedPostsProps = {
  posts: BlogPostCardData[];
};

export function BlogRelatedPosts({ posts }: BlogRelatedPostsProps) {
  if (posts.length === 0) return null;

  return (
    <section
      aria-labelledby="blog-related-heading"
      className="border-t border-sop-neutral-grayalpha-100 pt-10"
    >
      <h2
        id="blog-related-heading"
        className="mb-6 sop-headline-sm-medium text-sop-neutral-gray-200"
      >
        บทความที่เกี่ยวข้อง
      </h2>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <BlogPostCard key={post.id} post={post} prefetch={false} />
        ))}
      </div>
    </section>
  );
}
