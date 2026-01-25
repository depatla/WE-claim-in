"use client";

import { Box, Typography } from "@mui/material";

export default function NomineesPage() {
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5">Nominees</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        Manage nominees for this insurance.
      </Typography>
    </Box>
  );
}
