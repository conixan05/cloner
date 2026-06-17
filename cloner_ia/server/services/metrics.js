export function initialMetrics(evaluationTier, planId) {
  if (evaluationTier === 'full') {
    return {
      followers: planId === 'pro' ? 4200 : 1200,
      engagement: planId === 'pro' ? 5.2 : 3.1,
      revenue: planId === 'pro' ? 185000 : 42000,
      posts: planId === 'pro' ? 8 : 2,
      lifetime_earnings: planId === 'pro' ? 185000 : 42000,
    };
  }
  return {
    followers: 0,
    engagement: 0.3,
    revenue: 0,
    posts: 0,
    lifetime_earnings: 0,
  };
}

export function tickMetrics(current, evaluationTier) {
  const base = current || {
    followers: 0,
    engagement: 0,
    revenue: 0,
    posts: 0,
    lifetime_earnings: 0,
  };
  const growth = evaluationTier === 'full'
    ? { followers: 12 + Math.floor(Math.random() * 28), revenue: 8000 + Math.floor(Math.random() * 22000), engagement: 0.05 }
    : {
      followers: Math.random() > 0.82 ? 1 : 0,
      revenue: 180 + Math.floor(Math.random() * 520),
      engagement: 0.01,
    };

  return {
    followers: base.followers + growth.followers,
    engagement: Math.min(12, +(base.engagement + growth.engagement).toFixed(1)),
    revenue: base.revenue + growth.revenue,
    posts: base.posts + (Math.random() > 0.85 ? 1 : 0),
    lifetime_earnings: base.lifetime_earnings + growth.revenue,
  };
}
