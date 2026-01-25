"use client";

import { useEffect, useState } from "react";
import Grid from "@mui/material/Grid";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import CircularProgress from "@mui/material/CircularProgress";
import Alert from "@mui/material/Alert";

import {
  People as PeopleIcon,
  Assignment as AssignmentIcon,
  HourglassTop as HourglassTopIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Folder as FolderIcon,
} from "@mui/icons-material";
import { GlassCard } from "./components/GlassCard";

type StatsData = {
  totalUsers: number;
  totalInsurances: number;
  activeInsurances: number;
  expiredInsurances: number;
  totalAgents?: number;
};

export default function DashboardPage() {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchStats = async () => {
      try {
        console.log("📊 Fetching dashboard stats...");
        const response = await fetch("/dashboard/api/overview/stats", {
          credentials: "include",
          method: "GET",
        });

        console.log("📈 Response status:", response.status);
        console.log("📈 Response headers:", {
          contentType: response.headers.get("content-type"),
        });

        const text = await response.text();
        console.log("📋 Response text:", text);

        if (!response.ok) {
          throw new Error(
            `Failed to fetch dashboard stats (${response.status}): ${text}`
          );
        }

        const data = JSON.parse(text);
        console.log("✅ Stats data:", data);
        setStats(data.stats);
      } catch (err) {
        const errorMsg =
          err instanceof Error ? err.message : "Failed to load dashboard data";
        console.error("❌ Error:", errorMsg);
        setError(errorMsg);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "400px",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">
          <strong>Error:</strong> {error}
          <br />
          <small>Check browser console for more details (F12)</small>
        </Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: "1400px", mx: "auto", mt: 2 }}>
      <Typography
        variant="h5"
        sx={{
          mb: 3,
          fontWeight: 700,
          color: "#1A1A1A",
        }}
      >
        Dashboard Overview
      </Typography>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <GlassCard
            title="Total Users"
            value={stats?.totalUsers || 0}
            icon={<PeopleIcon />}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <GlassCard
            title="Total Insurances"
            value={stats?.totalInsurances || 0}
            icon={<AssignmentIcon />}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <GlassCard
            title="Active Insurances"
            value={stats?.activeInsurances || 0}
            icon={<HourglassTopIcon />}
          />
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 4 }}>
          <GlassCard
            title="Expired Insurances"
            value={stats?.expiredInsurances || 0}
            icon={<CheckCircleIcon />}
          />
        </Grid>

        {stats?.totalAgents !== undefined && (
          <Grid size={{ xs: 12, sm: 6, md: 4 }}>
            <GlassCard
              title="Total Agents"
              value={stats.totalAgents}
              icon={<CancelIcon />}
            />
          </Grid>
        )}
      </Grid>
    </Box>
  );
}
