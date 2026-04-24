package com.travelbuddy.service;

import com.itextpdf.io.font.constants.StandardFonts;
import com.itextpdf.kernel.colors.ColorConstants;
import com.itextpdf.kernel.colors.DeviceRgb;
import com.itextpdf.kernel.font.PdfFont;
import com.itextpdf.kernel.font.PdfFontFactory;
import com.itextpdf.kernel.geom.PageSize;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.borders.SolidBorder;
import com.itextpdf.layout.element.*;
import com.itextpdf.layout.properties.BorderRadius;
import com.itextpdf.layout.properties.TextAlignment;
import com.itextpdf.layout.properties.UnitValue;
import com.travelbuddy.domain.Itinerary;
import com.travelbuddy.domain.ItineraryBlock;
import com.travelbuddy.domain.Trip;
import com.travelbuddy.repository.ItineraryRepository;
import com.travelbuddy.repository.TripRepository;
import com.travelbuddy.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PdfService {

    private final TripRepository tripRepository;
    private final ItineraryRepository itineraryRepository;
    private final UserRepository userRepository;

    private static final DeviceRgb PRIMARY_BLUE = new DeviceRgb(14, 165, 233);
    private static final DeviceRgb DARK_NAVY = new DeviceRgb(15, 23, 42);
    private static final DeviceRgb LIGHT_GRAY = new DeviceRgb(248, 250, 252);
    private static final DeviceRgb ACCENT_GREEN = new DeviceRgb(34, 197, 94);
    private static final DateTimeFormatter DATE_FMT =
        DateTimeFormatter.ofPattern("dd MMM yyyy").withLocale(Locale.ENGLISH);

    public byte[] generateItineraryPdf(UUID tripId, String userEmail) {
        Trip trip = tripRepository.findById(tripId)
            .orElseThrow(() -> new RuntimeException("Trip not found"));

        Itinerary itinerary = itineraryRepository.findByTripId(tripId).orElse(null);

        try (ByteArrayOutputStream bos = new ByteArrayOutputStream()) {
            PdfWriter writer = new PdfWriter(bos);
            PdfDocument pdfDoc = new PdfDocument(writer);
            Document document = new Document(pdfDoc, PageSize.A4);
            document.setMargins(40, 50, 40, 50);

            PdfFont bold = PdfFontFactory.createFont(StandardFonts.HELVETICA_BOLD);
            PdfFont regular = PdfFontFactory.createFont(StandardFonts.HELVETICA);

            // Header
            addHeader(document, trip, bold, regular);

            // Trip Summary Box
            addTripSummary(document, trip, bold, regular);

            // Itinerary Days
            if (itinerary != null && !itinerary.getBlocks().isEmpty()) {
                addItineraryBlocks(document, itinerary, bold, regular);
            } else {
                document.add(new Paragraph(
                    "Your itinerary is being generated. Download again after planning is complete.")
                    .setFont(regular).setFontSize(11).setFontColor(ColorConstants.GRAY)
                    .setTextAlignment(TextAlignment.CENTER).setMarginTop(20));
            }

            // Footer
            addFooter(document, bold, regular);

            document.close();
            return bos.toByteArray();

        } catch (IOException e) {
            log.error("Failed to generate PDF for trip {}", tripId, e);
            throw new RuntimeException("PDF generation failed", e);
        }
    }

    private void addHeader(Document doc, Trip trip, PdfFont bold, PdfFont regular) throws IOException {
        Table headerTable = new Table(UnitValue.createPercentArray(new float[]{3f, 1f}))
            .setWidth(UnitValue.createPercentValue(100))
            .setBackgroundColor(DARK_NAVY);

        Cell titleCell = new Cell().setBorder(null).setPadding(15);
        titleCell.add(new Paragraph("TravelBuddy")
            .setFont(bold).setFontSize(22).setFontColor(PRIMARY_BLUE));
        titleCell.add(new Paragraph("Your AI-Powered Travel Itinerary")
            .setFont(regular).setFontSize(10).setFontColor(ColorConstants.WHITE).setMarginTop(2));
        headerTable.addCell(titleCell);

        Cell dateCell = new Cell().setBorder(null).setPadding(15)
            .setTextAlignment(TextAlignment.RIGHT);
        dateCell.add(new Paragraph("Generated")
            .setFont(regular).setFontSize(9).setFontColor(ColorConstants.LIGHT_GRAY));
        dateCell.add(new Paragraph(DATE_FMT.format(LocalDate.now()))
            .setFont(bold).setFontSize(10).setFontColor(ColorConstants.WHITE));
        headerTable.addCell(dateCell);

        doc.add(headerTable);
        doc.add(new Paragraph("\n"));
    }

    private void addTripSummary(Document doc, Trip trip, PdfFont bold, PdfFont regular) throws IOException {
        doc.add(new Paragraph("Trip Overview")
            .setFont(bold).setFontSize(16).setFontColor(DARK_NAVY).setMarginBottom(8));

        Table infoTable = new Table(UnitValue.createPercentArray(new float[]{1f, 1f, 1f}))
            .setWidth(UnitValue.createPercentValue(100))
            .setBackgroundColor(LIGHT_GRAY)
            .setBorderRadius(new BorderRadius(8));

        addInfoCell(infoTable, "From", trip.getOrigin(), bold, regular);
        addInfoCell(infoTable, "To", trip.getDestination(), bold, regular);
        addInfoCell(infoTable, "Departure",
            DATE_FMT.format(trip.getDepartureDate()), bold, regular);

        if (trip.getReturnDate() != null) {
            addInfoCell(infoTable, "Return",
                DATE_FMT.format(trip.getReturnDate()), bold, regular);
        }
        addInfoCell(infoTable, "Travellers", String.valueOf(trip.getPartySize()), bold, regular);
        if (trip.getBudgetTotal() != null) {
            addInfoCell(infoTable, "Budget",
                trip.getCurrency() + " " + trip.getBudgetTotal().toPlainString(), bold, regular);
        }

        doc.add(infoTable);
        doc.add(new Paragraph("\n"));
    }

    private void addInfoCell(Table table, String label, String value,
            PdfFont bold, PdfFont regular) throws IOException {
        Cell cell = new Cell().setBorder(null).setPadding(12);
        cell.add(new Paragraph(label)
            .setFont(regular).setFontSize(9).setFontColor(ColorConstants.GRAY));
        cell.add(new Paragraph(value)
            .setFont(bold).setFontSize(12).setFontColor(DARK_NAVY));
        table.addCell(cell);
    }

    private void addItineraryBlocks(Document doc, Itinerary itin,
            PdfFont bold, PdfFont regular) throws IOException {
        doc.add(new Paragraph("Day-by-Day Itinerary")
            .setFont(bold).setFontSize(16).setFontColor(DARK_NAVY)
            .setMarginTop(10).setMarginBottom(8));

        Map<Integer, List<ItineraryBlock>> byDay = itin.getBlocks().stream()
            .sorted(Comparator.comparingInt(ItineraryBlock::getSortOrder))
            .collect(Collectors.groupingBy(
                ItineraryBlock::getDayNumber,
                TreeMap::new,
                Collectors.toList()));

        DateTimeFormatter dayFmt = DateTimeFormatter.ofPattern("EEEE, dd MMM")
            .withLocale(Locale.ENGLISH);
        DateTimeFormatter timeFmt = DateTimeFormatter.ofPattern("HH:mm");

        for (Map.Entry<Integer, List<ItineraryBlock>> entry : byDay.entrySet()) {
            int day = entry.getKey();
            List<ItineraryBlock> blocks = entry.getValue();

            String dayLabel = "Day " + day;
            if (!blocks.isEmpty() && blocks.get(0).getBlockDate() != null) {
                dayLabel += " \u2014 " + dayFmt.format(blocks.get(0).getBlockDate());
            }

            Paragraph dayHeader = new Paragraph(dayLabel)
                .setFont(bold).setFontSize(13).setFontColor(PRIMARY_BLUE)
                .setBackgroundColor(LIGHT_GRAY).setPadding(8)
                .setMarginTop(8).setMarginBottom(4);
            doc.add(dayHeader);

            for (ItineraryBlock block : blocks) {
                Table blockRow = new Table(UnitValue.createPercentArray(new float[]{0.8f, 3f}))
                    .setWidth(UnitValue.createPercentValue(100))
                    .setMarginBottom(2);

                // Time cell
                Cell timeCell = new Cell().setBorder(null).setPaddingLeft(4).setPaddingTop(6);
                if (block.getStartTime() != null) {
                    timeCell.add(new Paragraph(timeFmt.format(block.getStartTime()))
                        .setFont(bold).setFontSize(9).setFontColor(ColorConstants.GRAY));
                }
                blockRow.addCell(timeCell);

                // Content cell
                Cell contentCell = new Cell().setBorder(null).setPadding(6)
                    .setBorderLeft(new SolidBorder(getBlockColor(block.getBlockType()), 3));
                contentCell.add(new Paragraph(block.getTitle())
                    .setFont(bold).setFontSize(10).setFontColor(DARK_NAVY));
                if (block.getDescription() != null && !block.getDescription().isEmpty()) {
                    contentCell.add(new Paragraph(block.getDescription())
                        .setFont(regular).setFontSize(9).setFontColor(ColorConstants.GRAY)
                        .setMarginTop(2));
                }
                if (block.getLocationName() != null) {
                    contentCell.add(new Paragraph("\uD83D\uDCCD " + block.getLocationName())
                        .setFont(regular).setFontSize(8).setFontColor(ColorConstants.GRAY));
                }
                if (block.getPrice() != null) {
                    contentCell.add(new Paragraph(
                        "\uD83D\uDCB0 " + block.getCurrency() + " " + block.getPrice().toPlainString())
                        .setFont(bold).setFontSize(9).setFontColor(ACCENT_GREEN));
                }
                blockRow.addCell(contentCell);
                doc.add(blockRow);
            }
        }
    }

    private DeviceRgb getBlockColor(String blockType) {
        return switch (blockType) {
            case "TRANSPORT"     -> PRIMARY_BLUE;
            case "ACCOMMODATION" -> new DeviceRgb(168, 85, 247);
            case "MEAL"          -> ACCENT_GREEN;
            case "ATTRACTION"    -> new DeviceRgb(251, 146, 60);
            default              -> new DeviceRgb(148, 163, 184);
        };
    }

    private void addFooter(Document doc, PdfFont bold, PdfFont regular) throws IOException {
        doc.add(new Paragraph("\n"));
        doc.add(new LineSeparator(new com.itextpdf.kernel.pdf.canvas.draw.SolidLine(1f)));
        doc.add(new Paragraph(
            "Generated by TravelBuddy \u00B7 AI-Powered Travel Planning \u00B7 travelbuddy.in")
            .setFont(regular).setFontSize(8).setFontColor(ColorConstants.GRAY)
            .setTextAlignment(TextAlignment.CENTER).setMarginTop(8));
        doc.add(new Paragraph(
            "Prices and availability are estimates. Please verify before booking.")
            .setFont(regular).setFontSize(7).setFontColor(ColorConstants.LIGHT_GRAY)
            .setTextAlignment(TextAlignment.CENTER));
    }
}
