"use client";

import { Box, Typography } from "@mui/material";

export default function InsurancesPage() {
  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h5">Insurances</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        Manage all insurances for this person.
      </Typography>
    </Box>
  );
}
