import api from "./api";

const FinanceService = {
  summary: (startDate, endDate) =>
    api.get("/finance/summary", { params: { startDate, endDate } }).then((r) => r.data),
};

export default FinanceService;
