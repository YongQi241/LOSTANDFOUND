# TC-NF-02 - Heavy Query Performance Testing

## Test Configuration

- Environment: Local
- Tool: Grafana k6
- Virtual Users: 100
- Duration: 5 minutes
- Think Time: 1 second

## Test Results

| Metric | Expected | Actual | Status |
|---|---|---|---|
| Virtual Users | 100 | 100 | PASS |
| Duration | 5 minutes | 5 minutes | PASS |
| Total Requests | Recorded | 10,781 | INFO |
| Throughput | Recorded | 35.55 req/s | INFO |
| Average Response Time | Recorded | 1.79s | INFO |
| P90 Response Time | Recorded | 2.10s | INFO |
| P95 Response Time | <= 2s | 2.37s | FAIL |
| Maximum Response Time | Recorded | 5.58s | INFO |
| HTTP Error Rate | < 1% | 0% | PASS |
| Successful Checks | > 99% | 100% | PASS |

## Overall Result

FAIL

## Findings

The system successfully processed all 10,781 requests
without HTTP errors. All 53,905 checks passed.

However, the P95 response time reached 2.37 seconds,
exceeding the required threshold by 370 ms (18.5%).

## Recommendation

Investigate database query execution, connection pool
utilization, server resource usage and filtering performance.

Retest under the same workload after optimization.
