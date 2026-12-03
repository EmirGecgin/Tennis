/** 5'ten 1'e her yıldız için yorum sayısı. */
export function ratingDistribution(ratings: readonly number[]): { stars: number; count: number }[] {
  return [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: ratings.filter((rating) => rating === stars).length,
  }));
}
