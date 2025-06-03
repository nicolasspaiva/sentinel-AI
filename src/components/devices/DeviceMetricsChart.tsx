'use client';

import type { DeviceMetricHistory } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Legend } from 'recharts';
import { format } from 'date-fns';

interface DeviceMetricsChartProps {
  metricHistory: DeviceMetricHistory;
  className?: string;
}

export function DeviceMetricsChart({ metricHistory, className }: DeviceMetricsChartProps) {
  const chartData = metricHistory.data.map(dp => ({
    ...dp,
    timestamp: new Date(dp.timestamp).getTime(), // Convert to timestamp for Recharts
    formattedTimestamp: format(new Date(dp.timestamp), 'HH:mm'), // For XAxis label
  }));

  const chartConfig = {
    [metricHistory.metricName]: {
      label: `${metricHistory.metricName} (${metricHistory.unit})`,
      color: 'hsl(var(--chart-1))',
    },
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{metricHistory.metricName} Trend</CardTitle>
        <CardDescription>Last {metricHistory.data.length} readings</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <LineChart
            accessibilityLayer
            data={chartData}
            margin={{
              top: 5,
              right: 10,
              left: -20, // Adjust for YAxis labels
              bottom: 0,
            }}
          >
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="formattedTimestamp"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              // interval="preserveStartEnd" // Show more labels if space allows
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => `${value} ${metricHistory.unit}`}
              domain={['auto', 'auto']}
            />
            <ChartTooltip
              cursor={true}
              content={
                <ChartTooltipContent
                  indicator="line"
                  labelFormatter={(value, payload) => {
                    if (payload && payload.length > 0 && payload[0].payload.timestamp) {
                      return format(new Date(payload[0].payload.timestamp), "MMM d, yyyy HH:mm:ss");
                    }
                    return value;
                  }}
                  formatter={(value, name) => [`${value} ${metricHistory.unit}`, name]}
                />
              }
            />
            <Line
              dataKey="value"
              name={metricHistory.metricName}
              type="monotone"
              stroke={`hsl(var(--chart-1))`}
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
