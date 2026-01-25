"use client";

import { Box, Typography } from "@mui/material";

export default function InsurancePage() {
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5">Insurance Details</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        View and manage insurance details.
      </Typography>
    </Box>
  );
}
