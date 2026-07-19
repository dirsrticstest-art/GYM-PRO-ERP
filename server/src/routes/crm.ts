import { Router } from "express";
import { CRMController } from "../controllers/crmController";
import { authenticate } from "../middlewares/auth";
import { validate } from "../utils/validate";
import {
  createLeadSchema, updateLeadSchema, leadQuerySchema, convertLeadSchema,
  createFollowUpSchema, updateFollowUpSchema, followUpQuerySchema,
  createTicketSchema, updateTicketSchema, ticketQuerySchema,
  createCampaignSchema, updateCampaignSchema,
  createSegmentSchema, updateSegmentSchema,
} from "../validators/crmValidator";

const router = Router();
const c = new CRMController();

router.use(authenticate);

router.get("/dashboard", c.getDashboard);
router.get("/analytics", c.getAnalytics);

router.get("/leads", validate(leadQuerySchema, "query"), c.listLeads);
router.post("/leads", validate(createLeadSchema), c.createLead);
router.get("/leads/:id", c.getLead);
router.put("/leads/:id", validate(updateLeadSchema), c.updateLead);
router.delete("/leads/:id", c.deleteLead);
router.put("/leads/:id/convert", validate(convertLeadSchema), c.convertLead);

router.get("/follow-ups", validate(followUpQuerySchema, "query"), c.listFollowUps);
router.post("/follow-ups", validate(createFollowUpSchema), c.createFollowUp);
router.put("/follow-ups/:id", validate(updateFollowUpSchema), c.updateFollowUp);
router.delete("/follow-ups/:id", c.deleteFollowUp);

router.get("/tickets", validate(ticketQuerySchema, "query"), c.listTickets);
router.post("/tickets", validate(createTicketSchema), c.createTicket);
router.put("/tickets/:id", validate(updateTicketSchema), c.updateTicket);
router.delete("/tickets/:id", c.deleteTicket);

router.get("/campaigns", c.listCampaigns);
router.post("/campaigns", validate(createCampaignSchema), c.createCampaign);
router.put("/campaigns/:id", validate(updateCampaignSchema), c.updateCampaign);
router.delete("/campaigns/:id", c.deleteCampaign);

router.get("/segments", c.listSegments);
router.post("/segments", validate(createSegmentSchema), c.createSegment);
router.put("/segments/:id", validate(updateSegmentSchema), c.updateSegment);
router.delete("/segments/:id", c.deleteSegment);

export { router as crmRouter };
