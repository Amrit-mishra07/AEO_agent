import Skeleton from '@/components/ui/Skeleton';

export default function ReportSkeleton() {
  return (
    <div className="container document" aria-busy="true" aria-label="Loading report">
      <Skeleton width="36%" height={42}/>
      <Skeleton width="62%" height={24} style={{margin:'24px 0'}}/>
      <Skeleton height={250}/>
      <Skeleton width="22%" height={28} style={{margin:'32px 0 16px'}}/>
      <Skeleton height={210}/>
    </div>
  );
}
