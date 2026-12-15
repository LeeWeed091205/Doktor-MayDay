package com.example.drmayday.repository;

import com.example.drmayday.entity.DailyUasLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface DailyUasLogRepository extends JpaRepository<DailyUasLog, Long> {

    Optional<DailyUasLog> findByPatientIdAndScoreDate(Long patientId, LocalDate scoreDate);

    boolean existsByPatientIdAndScoreDate(Long patientId, LocalDate scoreDate);

    List<DailyUasLog> findByTrackingCycleIdOrderByScoreDateAsc(Long trackingCycleId);

    long countByTrackingCycleIdAndDayStatus(Long trackingCycleId, String dayStatus);

    @Query("SELECT d.trackingCycleId, COUNT(d) FROM DailyUasLog d "
            + "WHERE d.trackingCycleId IN :cycleIds AND d.dayStatus = :dayStatus "
            + "GROUP BY d.trackingCycleId")
    List<Object[]> countByTrackingCycleIdsAndDayStatus(@Param("cycleIds") Collection<Long> cycleIds,
                                                       @Param("dayStatus") String dayStatus);

    /**
     * Optional filters. A null bind parameter reaches PostgreSQL untyped (bytea) and breaks `:p IS NULL OR ...`
     * (BE-11), so the null cases are resolved here and the queries only ever see typed values.
     */
    default List<DailyUasLog> findByPatientIdFiltered(Long patientId, LocalDate fromDate, LocalDate toDate, Long cycleId) {
        LocalDate from = fromDate != null ? fromDate : LocalDate.of(1900, 1, 1);
        LocalDate to = toDate != null ? toDate : LocalDate.of(2999, 12, 31);
        return cycleId == null
                ? findByPatientIdAndDateRange(patientId, from, to)
                : findByPatientIdAndDateRangeAndCycle(patientId, from, to, cycleId);
    }

    @Query("SELECT d FROM DailyUasLog d WHERE d.patientId = :patientId "
            + "AND d.scoreDate >= :fromDate AND d.scoreDate <= :toDate "
            + "ORDER BY d.scoreDate DESC, d.dailyUasLogId DESC")
    List<DailyUasLog> findByPatientIdAndDateRange(@Param("patientId") Long patientId,
                                                  @Param("fromDate") LocalDate fromDate,
                                                  @Param("toDate") LocalDate toDate);

    @Query("SELECT d FROM DailyUasLog d WHERE d.patientId = :patientId "
            + "AND d.scoreDate >= :fromDate AND d.scoreDate <= :toDate AND d.trackingCycleId = :cycleId "
            + "ORDER BY d.scoreDate DESC, d.dailyUasLogId DESC")
    List<DailyUasLog> findByPatientIdAndDateRangeAndCycle(@Param("patientId") Long patientId,
                                                          @Param("fromDate") LocalDate fromDate,
                                                          @Param("toDate") LocalDate toDate,
                                                          @Param("cycleId") Long cycleId);
}
