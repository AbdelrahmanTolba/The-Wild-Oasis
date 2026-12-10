import styled from "styled-components";

import BookingTable from "../features/bookings/BookingTable";
import BookingTableOperations from "../features/bookings/BookingTableOperations";
import AddBooking from "../features/bookings/AddBooking";
import Heading from "../ui/Heading";
import Row from "../ui/Row";

const HeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: 2.4rem;
`;

function Bookings() {
  return (
    <>
      <Row type="horizontal">
        <Heading as="h1">All bookings</Heading>
        <HeaderActions>
          <BookingTableOperations />
          <AddBooking />
        </HeaderActions>
      </Row>

      <BookingTable />
    </>
  );
}

export default Bookings;
