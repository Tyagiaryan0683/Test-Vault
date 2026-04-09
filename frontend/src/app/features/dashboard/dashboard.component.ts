import { Component, OnInit, ViewChild, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DashboardService } from '../../core/services/dashboard.service';
import { ThemeService } from '../../core/services/theme.service';
import { NgApexchartsModule, ChartComponent } from 'ng-apexcharts';
// ... (imports remain same)

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, NgApexchartsModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss'
})
export class DashboardComponent implements OnInit {
  public chartOptions: any;
  dashboardData: any = null;
  loading = true;

  constructor(
    private dashboardService: DashboardService,
    private themeService: ThemeService
  ) {
    // Re-initialize chart options when theme changes
    effect(() => {
      if (this.dashboardData) {
        this.initChart();
      }
    });
  }

  ngOnInit(): void {
    this.dashboardService.getOrgDashboard().subscribe({
      next: (res) => {
        this.dashboardData = res.data;
        this.initChart();
        this.loading = false;
      },
      error: () => (this.loading = false)
    });
  }

  private initChart() {
    const isDark = this.themeService.currentTheme() === 'dark';
    const textColor = isDark ? '#a0a0bd' : '#5e5e7a';
    const valueColor = isDark ? '#ffffff' : '#1a1a2e';

    const stats = this.dashboardData.executionStats;
    const pass = stats.find((s: any) => s._id === 'PASS')?.count || 0;
    const fail = stats.find((s: any) => s._id === 'FAIL')?.count || 0;
    const skip = stats.find((s: any) => s._id === 'SKIP')?.count || 0;

    this.chartOptions = {
      series: [pass, fail, skip],
      chart: {
        height: 350,
        type: 'donut',
        dropShadow: {
            enabled: isDark,
            color: '#00f0ff',
            top: 0,
            left: 0,
            blur: 10,
            opacity: 0.2
        }
      },
      labels: ['Pass', 'Fail', 'Skip'],
      colors: ['#00ff88', '#ff0055', '#ffb800'],
      stroke: {
        show: false
      },
      dataLabels: {
        enabled: false
      },
      plotOptions: {
        pie: {
          donut: {
            size: '75%',
            background: 'transparent',
            labels: {
              show: true,
              name: {
                show: true,
                color: textColor,
                offsetY: -10
              },
              value: {
                show: true,
                color: valueColor,
                fontSize: '24px',
                fontWeight: 700,
                offsetY: 10
              },
              total: {
                show: true,
                label: 'Total Executions',
                color: textColor,
                formatter: (w: any) => {
                  return w.globals.seriesTotals.reduce((a: number, b: number) => a + b, 0);
                }
              }
            }
          }
        }
      },
      legend: {
        show: false
      }
    };
  }
}
