"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  Container,
  Grid,
  Paper,
  Typography,
  Card,
  CardContent,
  CircularProgress,
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from "@mui/material";
import PersonIcon from "@mui/icons-material/Person";
import AssignmentIcon from "@mui/icons-material/Assignment";
import GroupIcon from "@mui/icons-material/Group";
import { DateTime } from "luxon";

type StatsData = {
  totalUsers: number;
  totalInsurances: number;
  totalAgents?: number;
  activeInsurances: number;
  expiredInsurances: number;
};

type RecentUser = {
  id: number;
  fullName: string;
  mobile: string;
  createdAt: string;
};

type RecentInsurance = {
  id: number;
  companyName: string;
  insuranceNumber: string;
  insuranceType: string;
  insuranceToDate: string;
  userName: string;
};

export default function OverviewPage() {
  const router = useRouter();
  const [stats, setStats] = useState<StatsData | null>(null);
  const [recentUsers, setRecentUsers] = useState<RecentUser[]>([]);
  const [recentInsurances, setRecentInsurances] = useState<RecentInsurance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      try {
        console.log("📊 Fetching dashboard stats...");
        
        const [statsRes, usersRes, insurancesRes] = await Promise.all([
          fetch("/dashboard/api/overview/stats", { credentials: "include" }),
          fetch("/dashboard/api/overview/recent-users", { credentials: "include" }),
          fetch("/dashboard/api/overview/recent-insurances", { credentials: "include" }),
        ]);

        console.log("📈 Stats Response:", statsRes.status);
        console.log("👥 Users Response:", usersRes.status);
        console.log("📋 Insurances Response:", insurancesRes.status);

        if (!statsRes.ok || !usersRes.ok || !insurancesRes.ok) {
          const errorStats = await statsRes.text();
          const errorUsers = await usersRes.text();
          const errorIns = await insurancesRes.text();
          
          console.error("Stats Error:", errorStats);
          console.error("Users Error:", errorUsers);
          console.error("Insurances Error:", errorIns);
          
          throw new Error(`Failed to fetch data - Stats: ${statsRes.status}, Users: ${usersRes.status}, Insurances: ${insurancesRes.status}`);
        }

        const statsData = await statsRes.json();
        const usersData = await usersRes.json();
        const insurancesData = await insurancesRes.json();

        console.log("✅ Stats Data:", statsData);
        console.log("✅ Users Data:", usersData);
        console.log("✅ Insurances Data:", insurancesData);

        setStats(statsData.stats);
        setRecentUsers(usersData.users);
        setRecentInsurances(insurancesData.insurances);
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        console.error("❌ Error:", errorMsg);
        setError(errorMsg || "Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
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
        <Alert severity="error">{error}</Alert>
      </Box>
    );
  }

  const formatDate = (date: string) =>
    DateTime.fromISO(date)
      .setZone("Asia/Kolkata")
      .toFormat("dd MMM yyyy");

  const isExpired = (toDate: string) => {
    const today = DateTime.now().setZone("Asia/Kolkata").startOf("day");
    const endDate = DateTime.fromISO(toDate).startOf("day");
    return endDate < today;
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      {/* HEADER */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
          Dashboard Overview
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Welcome! Here's a summary of your data.
        </Typography>
      </Box>

      {/* STATS CARDS */}
      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            sx={{
              background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
              color: "white",
            }}
          >
            <CardContent>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                <Box>
                  <Typography variant="caption" sx={{ opacity: 0.8 }}>
                    Total Users
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700 }}>
                    {stats?.totalUsers || 0}
                  </Typography>
                </Box>
                <PersonIcon sx={{ fontSize: 40, opacity: 0.6 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            sx={{
              background: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
              color: "white",
            }}
          >
            <CardContent>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                <Box>
                  <Typography variant="caption" sx={{ opacity: 0.8 }}>
                    Total Insurances
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700 }}>
                    {stats?.totalInsurances || 0}
                  </Typography>
                </Box>
                <AssignmentIcon sx={{ fontSize: 40, opacity: 0.6 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            sx={{
              background: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
              color: "white",
            }}
          >
            <CardContent>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                <Box>
                  <Typography variant="caption" sx={{ opacity: 0.8 }}>
                    Active Insurances
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700 }}>
                    {stats?.activeInsurances || 0}
                  </Typography>
                </Box>
                <AssignmentIcon sx={{ fontSize: 40, opacity: 0.6 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <Card
            sx={{
              background: "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
              color: "white",
            }}
          >
            <CardContent>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                <Box>
                  <Typography variant="caption" sx={{ opacity: 0.8 }}>
                    Expired Insurances
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700 }}>
                    {stats?.expiredInsurances || 0}
                  </Typography>
                </Box>
                <AssignmentIcon sx={{ fontSize: 40, opacity: 0.6 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {stats?.totalAgents !== undefined && (
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card
              sx={{
                background: "linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)",
                color: "white",
              }}
            >
              <CardContent>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                  }}
                >
                  <Box>
                    <Typography variant="caption" sx={{ opacity: 0.8 }}>
                      Total Agents
                    </Typography>
                    <Typography variant="h4" sx={{ fontWeight: 700 }}>
                      {stats?.totalAgents || 0}
                    </Typography>
                  </Box>
                  <GroupIcon sx={{ fontSize: 40, opacity: 0.6 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        )}
      </Grid>

      {/* RECENT USERS */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              Recent Users
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: "action.hover" }}>
                    <TableCell>Name</TableCell>
                    <TableCell>Mobile</TableCell>
                    <TableCell>Date</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recentUsers.length > 0 ? (
                    recentUsers.map((user) => (
                      <TableRow
                        key={user.id}
                        hover
                        sx={{ cursor: "pointer" }}
                        onClick={() => router.push(`/dashboard/users/${user.id}`)}
                      >
                        <TableCell>{user.fullName}</TableCell>
                        <TableCell>{user.mobile}</TableCell>
                        <TableCell sx={{ fontSize: "0.875rem" }}>
                          {formatDate(user.createdAt)}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={3} sx={{ textAlign: "center" }}>
                        No users yet
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>

        {/* RECENT INSURANCES */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>
              Recent Insurances
            </Typography>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: "action.hover" }}>
                    <TableCell>Company</TableCell>
                    <TableCell>User</TableCell>
                    <TableCell>Expiry</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recentInsurances.length > 0 ? (
                    recentInsurances.map((insurance) => (
                      <TableRow
                        key={insurance.id}
                        hover
                        sx={{ cursor: "pointer" }}
                        onClick={() =>
                          router.push(
                            `/dashboard/users/${insurance.id}/insurances`
                          )
                        }
                      >
                        <TableCell>{insurance.companyName}</TableCell>
                        <TableCell sx={{ fontSize: "0.875rem" }}>
                          {insurance.userName}
                        </TableCell>
                        <TableCell
                          sx={{
                            fontSize: "0.875rem",
                            color: isExpired(insurance.insuranceToDate)
                              ? "error.main"
                              : "success.main",
                            fontWeight: 500,
                          }}
                        >
                          {formatDate(insurance.insuranceToDate)}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={3} sx={{ textAlign: "center" }}>
                        No insurances yet
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
}
